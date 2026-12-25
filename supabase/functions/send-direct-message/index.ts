import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';
import { appendSentNote, validateDirectMessage, type DirectMessage } from '../_shared/direct-message.ts';
import { withAppLabel } from '../_shared/sms-label.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface Delivery { sent: boolean; error?: string }

const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
});

// Sends to any typed phone or email, so only active supervisors may call it.
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);

  try {
    const authorization = req.headers.get('Authorization') ?? '';
    const token = authorization.replace(/^Bearer\s+/i, '');
    if (!token) return reply({ error: 'Please sign in again.' }, 401);

    // The caller's own session is used throughout, so database access rules still apply.
    const caller = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error: userError } = await caller.auth.getUser(token);
    if (userError || !user) return reply({ error: 'Please sign in again.' }, 401);
    const { data: isSupervisor, error: roleError } = await caller.rpc('is_supervisor');
    if (roleError || isSupervisor !== true) return reply({ error: 'Only supervisors can send these messages.' }, 403);

    let details: DirectMessage;
    try {
      details = validateDirectMessage(await req.json());
    } catch (error) {
      return reply({ error: error instanceof SyntaxError ? 'Message details are required.' : (error as Error).message }, 400);
    }

    const [sms, email] = await Promise.all([
      details.phone ? sendSms(details.phone, details.message) : undefined,
      details.email ? sendEmail(details.email, details.subject!, details.message) : undefined,
    ]);

    const sentTo = [sms?.sent && details.phone, email?.sent && details.email].filter((to): to is string => !!to);
    let noteSaved: boolean | undefined;
    if (details.requestId && sentTo.length) {
      noteSaved = await recordOnRequest(caller, details.requestId, sentTo, details.message);
    }

    // Always 200 once attempted: the screen reads each channel's result, so a partial send is never repeated.
    return reply({ sms, email, noteSaved });
  } catch (error) {
    console.error('send-direct-message failed:', error instanceof Error ? error.message : 'unknown error');
    return reply({ error: 'The message could not be sent.' }, 500);
  }
});

// deno-lint-ignore no-explicit-any
async function recordOnRequest(caller: any, id: string, sentTo: string[], message: string): Promise<boolean> {
  try {
    const { data: row, error: readError } = await caller.from('feedback').select('supervisor_notes')
      .eq('id', id).is('organization_id', null).eq('type', 'supervisor_request').like('title', 'Access code request:%').single();
    if (readError || !row) return false;
    const { data: saved, error } = await caller.from('feedback')
      .update({ supervisor_notes: appendSentNote(row.supervisor_notes, sentTo, message, new Date()) })
      .eq('id', id).select('id');
    return !error && !!saved?.length;
  } catch {
    return false;
  }
}

const smsErrors: Record<number, string> = {
  21211: 'That phone number is not valid.',
  21408: 'Texting is not turned on for that country.',
  21610: 'That person has opted out of texts from CabinBuddy.',
  21614: 'That number cannot receive texts. It may be a landline.',
};

async function sendSms(to: string, message: string): Promise<Delivery> {
  const sid = Deno.env.get('TWILIO_ACCOUNT_SID');
  const token = Deno.env.get('TWILIO_AUTH_TOKEN');
  const from = Deno.env.get('TWILIO_PHONE_NUMBER');
  if (!sid || !token || !from) return { sent: false, error: 'Texting is not set up.' };
  try {
    const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${btoa(`${sid}:${token}`)}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ To: to, From: from, Body: withAppLabel(message) }),
    });
    if (response.ok) return { sent: true };
    const failure = await response.json().catch(() => null);
    console.error(`Direct text failed [${response.status}] code ${failure?.code ?? 'unknown'}`);
    return { sent: false, error: smsErrors[failure?.code] ?? 'The text service did not accept the message.' };
  } catch {
    return { sent: false, error: 'The text service did not respond, so the text may or may not have gone out.' };
  }
}

async function sendEmail(to: string, subject: string, message: string): Promise<Delivery> {
  const key = Deno.env.get('RESEND_API_KEY');
  if (!key) return { sent: false, error: 'Email is not set up.' };
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'CabinBuddy <notifications@cabinbuddy.org>',
        to: [to],
        subject,
        text: `${message}\n\nCabinBuddy`,
        html: `<div style="font-family: Arial, sans-serif; max-width: 600px; line-height: 1.6;"><p>${escapeHtml(message).replace(/\r?\n/g, '<br>')}</p><p style="color: #666;">CabinBuddy</p></div>`,
      }),
    });
    if (response.ok) return { sent: true };
    console.error(`Direct email failed [${response.status}]`);
    return { sent: false, error: 'The email service did not accept the message.' };
  } catch {
    return { sent: false, error: 'The email service did not respond, so the email may or may not have gone out.' };
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] || character);
}
