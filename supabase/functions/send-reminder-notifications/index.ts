import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';
import { isContinuationOfPreviousStay, hasConsecutiveNextStay, getChainedEndDate, isActiveVisitReservation } from '../_shared/consecutive-stays.ts';

const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('Running reminder notification check...');
    
    // Check if any organizations have automated reminders enabled
    const { data: enabledOrgs, error: orgError } = await supabase
      .from('organizations')
      .select('id, name')
      .eq('automated_reminders_enabled', true);
    
    if (orgError) {
      console.error('Error fetching enabled organizations:', orgError);
      throw orgError;
    }
    
    if (!enabledOrgs || enabledOrgs.length === 0) {
      console.log('No organizations have automated reminders enabled');
      return new Response(JSON.stringify({ 
        success: true, 
        message: 'No organizations with automated reminders enabled' 
      }), {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          ...corsHeaders,
        },
      });
    }
    
    console.log(`Found ${enabledOrgs.length} organizations with automated reminders enabled`);

    // Helper: resolve family group lead contact by org + family group name.
    // NOTE: reservations.family_group is a text column with no FK to family_groups,
    // so PostgREST embedding cannot be used here.
    const familyGroupCache = new Map<string, any[]>();
    const getFamilyGroup = async (orgId: string, name: string) => {
      if (!familyGroupCache.has(orgId)) {
        const { data } = await supabase
          .from('family_groups')
          .select('name, lead_email, lead_name, lead_phone')
          .eq('organization_id', orgId);
        familyGroupCache.set(orgId, data || []);
      }
      const groups = familyGroupCache.get(orgId) || [];
      const target = (name || '').trim().toLowerCase();
      return groups.find((g: any) => (g.name || '').trim().toLowerCase() === target) || null;
    };

    // Cache complete scoped history so an unassigned week cannot hide a later host handoff.
    const stayCache = new Map<string, any[]>();
    const getOrganizationStays = async (orgId: string) => {
      const cached = stayCache.get(orgId);
      if (cached) return cached;
      const stays: any[] = [];
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await supabase
          .from('reservations')
          .select('id, start_date, end_date, family_group, host_assignments, organization_id, status, transfer_type')
          .eq('organization_id', orgId)
          .eq('status', 'confirmed')
          .order('id')
          .range(offset, offset + 999);
        if (error) throw error; // Failed lookahead must not send a misleading reminder.
        stays.push(...(data || []).filter(isActiveVisitReservation));
        if (!data || data.length < 1000) break;
      }
      stayCache.set(orgId, stays);
      return stays;
    };

    const isContinuation = async (reservation: any) =>
      isContinuationOfPreviousStay(reservation,
        await getOrganizationStays(reservation.organization_id));

    const hasNextStay = async (reservation: any) =>
      hasConsecutiveNextStay(reservation,
        await getOrganizationStays(reservation.organization_id));

    const chainedEndDate = async (reservation: any) =>
      getChainedEndDate(reservation, await getOrganizationStays(reservation.organization_id));

    // Helper: fall back to host assignment contacts when the group lead has no email
    const getReservationContact = async (reservation: any) => {
      const fg = await getFamilyGroup(reservation.organization_id, reservation.family_group);
      if (fg?.lead_email) {
        return { email: fg.lead_email, name: fg.lead_name || '', phone: fg.lead_phone || '' };
      }
      const hosts = Array.isArray(reservation.host_assignments) ? reservation.host_assignments : [];
      const host = hosts.find((h: any) => h?.host_email);
      if (host) {
        return { email: host.host_email, name: host.host_name || '', phone: host.host_phone || '' };
      }
      return null;
    };

    // Get upcoming reservations based on enabled reminder days
    const reminderDays = [];

    
    // Reminder days are driven entirely by active "before stay starts" templates
    for (const org of enabledOrgs) {
      console.log(`Checking scheduled start-of-stay templates for ${org.name}`);

      const { data: startTemplates, error: startTplError } = await supabase
        .from('reminder_templates')
        .select('id, reminder_type, days_in_advance, delivery_method')
        .eq('organization_id', org.id)
        .eq('is_active', true)
        .eq('trigger_event', 'before_start')
        .not('days_in_advance', 'is', null);

      if (startTplError) {
        console.error(`Error fetching start-of-stay templates for ${org.name}:`, startTplError);
        continue;
      }

      // Map each reminder day to its delivery method ('both' wins if templates disagree)
      const deliveryByDay = new Map<number, string>();
      for (const t of startTemplates || []) {
        const d = t.days_in_advance;
        if (typeof d !== 'number' || d <= 0) continue;
        const method = t.delivery_method || 'email';
        const existing = deliveryByDay.get(d);
        deliveryByDay.set(d, existing && existing !== method ? 'both' : method);
      }
      const orgReminderDays = Array.from(deliveryByDay.keys());

      console.log(`${org.name} has these reminder days enabled:`, orgReminderDays);

      
      // Process each enabled reminder day for this organization
      for (const days of orgReminderDays) {
        const targetDate = new Date();
        targetDate.setDate(targetDate.getDate() + days);
        const targetDateString = targetDate.toISOString().split('T')[0];
        
        console.log(`Checking for reservations ${days} days away (${targetDateString}) for ${org.name}`);
        
        // Query reservations for the target date from this specific organization
        const { data: reservations, error } = await supabase
          .from('reservations')
          .select('id, start_date, end_date, family_group, host_assignments, organization_id, status, transfer_type')
          .eq('start_date', targetDateString)
          .eq('status', 'confirmed')
          .eq('organization_id', org.id);
        
        if (error) {
          console.error(`Error fetching reservations for ${days} days:`, error);
          continue;
        }
        
        console.log(`Found ${reservations?.length || 0} reservations for ${days} days reminder for ${org.name}`);
        
        // Send reminder notifications
        for (const reservation of reservations || []) {
          if (!isActiveVisitReservation(reservation)) continue;
          const contact = await getReservationContact(reservation);
          if (!contact?.email) {
            console.log(`Skipping reservation ${reservation.id} - no contact email found`);
            continue;
          }
          if (await isContinuation(reservation)) {
            console.log(`Skipping arrival reminder for ${reservation.id} - family occupancy continues (no host handoff)`);
            continue;
          }
          const trueEndDate = await chainedEndDate(reservation);
          try {
            const notificationResponse = await supabase.functions.invoke('send-notification', {
              body: {
                type: 'reminder',
                organization_id: reservation.organization_id,
                reservation: {
                  id: reservation.id,
                  family_group_name: reservation.family_group,
                  check_in_date: reservation.start_date,
                  check_out_date: trueEndDate,
                  guest_email: contact.email,
                  guest_name: contact.name,
                  guest_phone: contact.phone,
                },

                days_until: days,
                delivery_method: deliveryByDay.get(days) || 'email',
              }
            });
            
            if (notificationResponse.error) {
              console.error(`Error sending reminder for reservation ${reservation.id}:`, notificationResponse.error);
            } else {
              console.log(`Reminder sent successfully for reservation ${reservation.id} (${days} days)`);
            }
          } catch (error) {
            console.error(`Failed to send reminder for reservation ${reservation.id}:`, error);
          }
        }
      }
    }

    // ---- Template-driven "before end of stay" reminders ----
    for (const org of enabledOrgs) {
      const { data: endTemplates, error: tplError } = await supabase
        .from('reminder_templates')
        .select('*')
        .eq('organization_id', org.id)
        .eq('is_active', true)
        .eq('trigger_event', 'before_end');

      if (tplError) {
        console.error(`Error fetching end-of-stay templates for ${org.name}:`, tplError);
        continue;
      }

      for (const tpl of endTemplates || []) {
        const days = tpl.days_in_advance ?? 1;
        const targetDate = new Date();
        targetDate.setDate(targetDate.getDate() + days);
        const targetDateString = targetDate.toISOString().split('T')[0];

        console.log(`[${org.name}] End-of-stay template "${tpl.reminder_type}": looking for stays ending ${targetDateString}`);

        const { data: reservations, error: resError } = await supabase
          .from('reservations')
          .select('id, start_date, end_date, family_group, host_assignments, organization_id, status, transfer_type')
          .eq('end_date', targetDateString)
          .eq('status', 'confirmed')
          .eq('organization_id', org.id);

        if (resError) {
          console.error(`Error fetching end-of-stay reservations for ${org.name}:`, resError);
          continue;
        }

        for (const reservation of reservations || []) {
          if (!isActiveVisitReservation(reservation)) continue;
          const contact = await getReservationContact(reservation);
          const email = contact?.email;
          if (!email) {
            console.log(`Skipping reservation ${reservation.id} - no contact email`);
            continue;
          }
          const fg = { lead_name: contact?.name };

          if (await hasNextStay(reservation)) {
            console.log(`Skipping departure reminder for ${reservation.id} - family occupancy continues into the next stay`);
            continue;
          }

          try {
            const response = await supabase.functions.invoke('send-notification', {
              body: {
                type: 'manual_template',
                organization_id: org.id,
                template: {
                  reminder_type: tpl.reminder_type,
                  subject_template: tpl.subject_template,
                  custom_message: tpl.custom_message,
                  checklist_items: tpl.checklist_items || [],
                  sms_message_template: tpl.sms_message_template || null,
                },
                delivery_method: tpl.delivery_method || 'email',
                recipients: [{
                  email,
                  name: fg?.lead_name || '',
                  familyGroup: reservation.family_group,
                  phone: contact?.phone || null,
                }],
                template_variables: {
                  guest_name: fg?.lead_name || '',
                  recipient_name: fg?.lead_name || '',
                  family_group_name: reservation.family_group,
                  check_in_date: reservation.start_date,
                  check_out_date: reservation.end_date,
                  organization_name: org.name,
                  days_until_departure: String(days),
                },
              }
            });

            if (response.error) {
              console.error(`Error sending end-of-stay reminder for ${reservation.id}:`, response.error);
            } else {
              console.log(`End-of-stay reminder sent for reservation ${reservation.id} (${days} days before departure)`);
            }
          } catch (err) {
            console.error(`Failed end-of-stay reminder for ${reservation.id}:`, err);
          }
        }
      }
    }

    
    
    return new Response(JSON.stringify({ success: true, message: 'Reminder notifications processed' }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in send-reminder-notifications function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);