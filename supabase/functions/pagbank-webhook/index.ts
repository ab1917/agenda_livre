import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// PagBank status → status interno
const statusMap: Record<string, string> = {
  PAID: 'approved',
  AUTHORIZED: 'pending',
  IN_ANALYSIS: 'pending',
  DECLINED: 'rejected',
  CANCELLED: 'cancelled',
  REFUNDED: 'refunded',
  WAITING: 'pending',
  AVAILABLE: 'approved',
};

async function triggerWhatsAppConfirmation(appointmentId: string): Promise<void> {
  try {
    const { data: appt, error } = await supabase
      .from('appointments')
      .select('id, client_name, client_phone, appointment_date, appointment_time, professional_id, service_id')
      .eq('id', appointmentId)
      .single();

    if (error || !appt || !appt.client_phone) return;

    const n8nUrl = Deno.env.get('N8N_URL') || 'https://n8n.ab7digital.com.br';
    const n8nApiKey = Deno.env.get('N8N_API_KEY') || 'ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd';

    await fetch(`${n8nUrl}/webhook/whatsapp/confirmation`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': n8nApiKey },
      body: JSON.stringify({
        appointment_id: appt.id,
        client_phone: appt.client_phone,
        client_name: appt.client_name,
        appointment_date: appt.appointment_date,
        appointment_time: appt.appointment_time,
        professional_id: appt.professional_id,
        service_id: appt.service_id,
        number: appt.client_phone,
      }),
    });
  } catch (err: any) {
    console.error('Erro ao chamar n8n para WhatsApp:', err.message);
  }
}

async function processWebhook(reqUrl: string, body: string): Promise<void> {
  let event: any;
  try {
    event = JSON.parse(body);
  } catch {
    console.error('Body inválido:', body);
    return;
  }

  console.log(`📩 PagBank webhook: ${JSON.stringify(event).substring(0, 300)}`);

  // PagBank envia charge ou order
  const chargeStatus = event.charges?.[0]?.status || event.status;
  const referenceId = event.reference_id || event.charges?.[0]?.reference_id;

  if (!referenceId) {
    console.error('reference_id não encontrado no evento');
    return;
  }

  const internalStatus = statusMap[chargeStatus] || 'pending';

  const paymentUpdate: any = { status: internalStatus };
  if (internalStatus === 'approved') {
    paymentUpdate.paid_at = new Date().toISOString();
  }

  const { error: updateErr } = await supabase
    .from('payments')
    .update(paymentUpdate)
    .eq('id', referenceId);

  if (updateErr) {
    console.error('Erro ao atualizar payment:', updateErr);
    return;
  }

  console.log(`✅ Payment ${referenceId} → ${internalStatus}`);

  // Atualizar agendamento
  const { data: appt } = await supabase
    .from('appointments')
    .select('id')
    .eq('payment_id', referenceId)
    .single();

  let confirmedAppointmentId: string | null = null;

  if (appt) {
    if (internalStatus === 'approved') {
      await supabase
        .from('appointments')
        .update({ status: 'confirmed', payment_status: 'paid', updated_at: new Date().toISOString() })
        .eq('id', appt.id);
      confirmedAppointmentId = appt.id;
    } else if (internalStatus === 'rejected' || internalStatus === 'cancelled') {
      await supabase
        .from('appointments')
        .update({ status: 'cancelled', payment_status: internalStatus, updated_at: new Date().toISOString() })
        .eq('id', appt.id);
    }
  }

  if (confirmedAppointmentId) {
    await triggerWhatsAppConfirmation(confirmedAppointmentId);
  }
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const body = await req.text();
  const reqUrl = req.url;

  const processing = processWebhook(reqUrl, body);
  try {
    (globalThis as any).EdgeRuntime?.waitUntil(processing);
  } catch {
    processing.catch(err => console.error('Erro background:', err));
  }

  return new Response(JSON.stringify({ received: true }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
});
