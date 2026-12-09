import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';
import { accessRequestDescription, validateAccessCodeRequest } from '../_shared/access-code-request.ts';

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface FeedbackNotificationRequest {
  feedback_id: string;
  type: string;
  title: string;
  description: string;
  email?: string;
  page?: string;
  organization_id?: string;
  access_request?: unknown;
}

const typeLabels: Record<string, string> = {
  bug: '🐛 Bug Report',
  feature: '💡 Feature Request',
  improvement: '🔧 Improvement Suggestion',
  general: '💬 General Feedback',
  supervisor_request: '📋 Supervisor Request',
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  let saved = false;
  try {
    let { feedback_id, type, title, description, email, page, organization_id, access_request }: FeedbackNotificationRequest = await req.json();
    if (access_request !== undefined) {
      let details;
      try {
        details = validateAccessCodeRequest(access_request);
        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(feedback_id)) throw new Error('Invalid request ID');
      } catch {
        return new Response(JSON.stringify({ error: 'Please check your request details.' }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      type = 'supervisor_request';
      title = `Access code request: ${details.cabin}`;
      description = accessRequestDescription(details);
      email = details.email;
      organization_id = undefined;
      // Store before alerting. The stable ID prevents retries creating duplicate requests or alerts.
      const { data: inserted, error: saveError } = await supabase.from('feedback').upsert({
        id: feedback_id, type, title, description, email, page: page || '/',
        organization_id: null, user_id: null, status: 'new',
      }, { onConflict: 'id', ignoreDuplicates: true }).select('id');
      if (saveError) throw new Error('Could not save access request');
      saved = true;
      if (!inserted?.length) {
        return new Response(JSON.stringify({ success: true, saved: true }), {
          status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    // Get all active supervisor emails
    const { data: supervisors, error: supError } = await supabase
      .from('supervisors')
      .select('*')
      .eq('is_active', true);

    if (supError || !supervisors || supervisors.length === 0) {
      console.error('No active supervisors found:', supError);
      return new Response(JSON.stringify(saved ? { success: true, saved: true, alertsSent: false } : { error: 'No active supervisors found' }), {
        status: saved ? 200 : 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get organization name if provided
    let orgName = 'Unknown';
    if (organization_id) {
      const { data: org } = await supabase
        .from('organizations')
        .select('name')
        .eq('id', organization_id)
        .single();
      if (org) orgName = org.name;
    }

    const typeLabel = typeLabels[type] || type;
    const subject = `[CabinBuddy Feedback] ${typeLabel}: ${title}`;

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; line-height: 1.6;">
        <h2 style="color: #2d5d2d; border-bottom: 2px solid #2d5d2d; padding-bottom: 10px;">
          ${typeLabel}
        </h2>
        
        <div style="background: #f5f5f5; padding: 16px; border-radius: 8px; margin: 16px 0;">
          <h3 style="margin-top: 0;">${escapeHtml(title)}</h3>
          <p>${escapeHtml(description).replace(/\n/g, '<br>')}</p>
        </div>

        <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px;">
          <tr>
            <td style="padding: 6px 12px; font-weight: bold; color: #666;">Organization:</td>
            <td style="padding: 6px 12px;">${escapeHtml(orgName)}</td>
          </tr>
          ${email ? `<tr>
            <td style="padding: 6px 12px; font-weight: bold; color: #666;">Submitter Email:</td>
            <td style="padding: 6px 12px;">${escapeHtml(email)}</td>
          </tr>` : ''}
          ${page ? `<tr>
            <td style="padding: 6px 12px; font-weight: bold; color: #666;">Page:</td>
            <td style="padding: 6px 12px;">${escapeHtml(page)}</td>
          </tr>` : ''}
          <tr>
            <td style="padding: 6px 12px; font-weight: bold; color: #666;">Feedback ID:</td>
            <td style="padding: 6px 12px; font-family: monospace; font-size: 12px;">${feedback_id}</td>
          </tr>
        </table>

        <p style="font-size: 13px; color: #888; margin-top: 24px;">
          View and manage this ${saved ? 'request' : 'feedback'} in the <strong>Supervisor Dashboard → ${saved ? 'Access Codes' : 'Feedback Inbox'}</strong> tab.
        </p>
      </div>
    `;

    const supervisorEmails = supervisors.map(s => s.email).filter(Boolean);
    console.log(`Sending feedback notification to ${supervisorEmails.length} supervisor(s)`);

    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "CabinBuddy <onboarding@resend.dev>",
        to: supervisorEmails,
        subject,
        html: htmlContent,
      }),
    }).catch(() => null);

    const emailSent = emailResponse?.ok === true;
    if (!emailSent) console.error('Feedback email delivery failed');

    // Text active supervisors who have a phone on their Supervisors record (access-code requests only)
    let smsResults: Array<{ sent: boolean }> = [];
    if (type === 'supervisor_request' && /access code/i.test(title)) {
      const phones = [...new Set((supervisors as Array<{ phone?: string | null }>).map(s => s.phone).filter((p): p is string => !!p))];
      const text = `CabinBuddy: ${title}${email ? ` from ${email}` : ''}. Details sent by email.`;
      smsResults = await Promise.all(phones.map(p => sendSms(p, text)));
    }

    return new Response(JSON.stringify({ success: saved || emailSent, saved, emailSent, smsSent: smsResults.filter(result => result.sent).length }), {
      status: saved || emailSent ? 200 : 502,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error sending feedback notification:", error);
    return new Response(JSON.stringify(saved ? { success: true, saved: true, alertsSent: false } : { error: 'Unable to process request' }), {
      status: saved ? 200 : 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] || character);
}

async function sendSms(to: string, body: string): Promise<{ sent: boolean }> {
  const sid = Deno.env.get("TWILIO_ACCOUNT_SID");
  const token = Deno.env.get("TWILIO_AUTH_TOKEN");
  const from = Deno.env.get("TWILIO_PHONE_NUMBER");
  if (!sid || !token || !from) return { sent: false };
  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: {
        "Authorization": `Basic ${btoa(`${sid}:${token}`)}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ To: to, From: from, Body: body.slice(0, 320) }),
    });
    if (!res.ok) {
      console.error(`Supervisor SMS failed [${res.status}]: ${await res.text()}`);
      return { sent: false };
    }
    return { sent: true };
  } catch (e) {
    console.error("Supervisor SMS error:", e);
    return { sent: false };
  }
}
