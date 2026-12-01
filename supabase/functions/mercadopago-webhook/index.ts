import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-api-key, x-signature, x-request-id',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const MP_WEBHOOK_SECRET = Deno.env.get("MP_WEBHOOK_SECRET") || "";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function validateSignature(
  xSignature: string,
  xRequestId: string,
  dataId: string,
  secret: string
): Promise<boolean> {
  try {
    const parts: Record<string, string> = {};
    xSignature.split(',').forEach(part => {
      const [k, v] = part.split('=');
      if (k && v) parts[k.trim()] = v.trim();
    });

    const ts = parts['ts'];
    const v1 = parts['v1'];

    if (!ts || !v1) {
      console.error('x-signature mal formatado:', xSignature);
      return false;
    }

    const templateParts: string[] = [];
    if (dataId) templateParts.push(`id:${dataId}`);
    if (xRequestId) templateParts.push(`request-id:${xRequestId}`);
    templateParts.push(`ts:${ts}`);
    const manifest = templateParts.join(';') + ';';

    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const sigBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(manifest));
    const computed = Array.from(new Uint8Array(sigBuffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');

    const valid = computed === v1;
    if (!valid) {
      console.error(`Assinatura inválida. manifest="${manifest}" computed="${computed}" expected="${v1}"`);
    }
    return valid;
  } catch (err) {
    console.error('Erro ao validar assinatura:', err);
    return false;
  }
}

async function triggerWhatsAppConfirmation(appointmentId: string): Promise<void> {
  try {
    // Buscar dados completos do agendamento
    const { data: appt, error } = await supabase
      .from('appointments')
      .select('id, client_name, client_phone, appointment_date, appointment_time, professional_id, service_id')
      .eq('id', appointmentId)
      .single();

    if (error || !appt) {
      console.error('❌ Erro ao buscar agendamento para WhatsApp:', error);
      return;
    }

    if (!appt.client_phone) {
      console.log('⚠️ Agendamento sem telefone, pulando WhatsApp');
      return;
    }

    const n8nUrl = Deno.env.get('N8N_URL') || 'https://n8n.ab7digital.com.br';
    const n8nApiKey = Deno.env.get('N8N_API_KEY') || 'ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd';

    const res = await fetch(`${n8nUrl}/webhook/whatsapp/confirmation`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': n8nApiKey,
      },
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

    if (res.ok) {
      console.log(`✅ WhatsApp de confirmação disparado para agendamento ${appointmentId}`);
    } else {
      const body = await res.text();
      console.error(`❌ Erro ao disparar WhatsApp: ${res.status} — ${body}`);
    }
  } catch (err: any) {
    console.error('❌ Erro ao chamar n8n para WhatsApp:', err.message);
  }
}

async function processWebhook(reqUrl: string, reqHeaders: Headers, body: string): Promise<void> {
  try {
    const url = new URL(reqUrl);

    // Validar assinatura
    const xSignature = reqHeaders.get('x-signature') || '';
    const xRequestId = reqHeaders.get('x-request-id') || '';
    const dataIdFromQuery = url.searchParams.get('data.id') || '';

    if (MP_WEBHOOK_SECRET && xSignature) {
      const isValid = await validateSignature(xSignature, xRequestId, dataIdFromQuery, MP_WEBHOOK_SECRET);
      if (!isValid) {
        console.warn('⚠️ Assinatura inválida — processando mesmo assim para não perder notificação');
      } else {
        console.log('✅ Assinatura do webhook válida');
      }
    }

    // Parse do body
    let event: any;
    try {
      event = JSON.parse(body);
    } catch {
      console.error('Body inválido:', body);
      return;
    }

    console.log(`📩 Evento: type=${event.type}, data.id=${event.data?.id}`);

    // Processar apenas eventos de pagamento
    if (event.type !== 'payment') {
      console.log(`Tipo de evento ignorado: ${event.type}`);
      return;
    }

    const mpPaymentId = event.data?.id;
    if (!mpPaymentId) {
      console.error('ID do pagamento não encontrado no evento');
      return;
    }

    // professional_id vem na query string da notification_url
    const professionalId = url.searchParams.get('professional_id');
    if (!professionalId) {
      console.error('professional_id não fornecido na URL');
      return;
    }

    // Buscar access_token do prestador
    const { data: settings, error: settingsError } = await supabase
      .from('payment_settings')
      .select('access_token')
      .eq('professional_id', professionalId)
      .eq('provider', 'mercadopago')
      .single();

    if (settingsError || !settings?.access_token) {
      console.error('Configurações MP não encontradas:', settingsError);
      return;
    }

    // Buscar detalhes do pagamento na API do MP
    const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/${mpPaymentId}`, {
      headers: {
        'Authorization': `Bearer ${settings.access_token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!mpRes.ok) {
      const errBody = await mpRes.json().catch(() => ({}));
      console.error('Erro ao buscar pagamento no MP:', mpRes.status, JSON.stringify(errBody));
      return;
    }

    const mpPayment = await mpRes.json();
    console.log(`💳 Pagamento MP ${mpPaymentId}: status=${mpPayment.status}, external_reference=${mpPayment.external_reference}`);

    // external_reference = UUID interno da tabela payments
    const internalPaymentId = mpPayment.external_reference;
    if (!internalPaymentId) {
      console.error('external_reference vazio — não é possível identificar o pagamento interno');
      return;
    }

    // Mapear status do MP para status interno (enum do banco)
    // Valores aceitos: pending, approved, rejected, cancelled, refunded
    const statusMap: Record<string, string> = {
      approved: 'approved',
      rejected: 'rejected',
      cancelled: 'cancelled',
      refunded: 'refunded',
      charged_back: 'rejected',
      in_process: 'pending',
      in_mediation: 'pending',
      authorized: 'pending',
    };
    const internalStatus = statusMap[mpPayment.status] || 'pending';

    // Atualizar tabela payments
    const paymentUpdate: any = {
      status: internalStatus,
      provider_payment_id: String(mpPaymentId),
    };
    if (internalStatus === 'approved') {
      paymentUpdate.paid_at = new Date().toISOString();
    }

    const { error: paymentUpdateError } = await supabase
      .from('payments')
      .update(paymentUpdate)
      .eq('id', internalPaymentId);

    if (paymentUpdateError) {
      console.error('Erro ao atualizar payments:', paymentUpdateError);
    } else {
      console.log(`✅ Payment ${internalPaymentId} atualizado para ${internalStatus}`);
    }

    // Atualizar agendamento
    const appointmentId = mpPayment.metadata?.appointment_id;

    let confirmedAppointmentId: string | null = null;

    if (appointmentId) {
      if (internalStatus === 'approved') {
        const { error: apptErr } = await supabase
          .from('appointments')
          .update({ status: 'confirmed', payment_status: 'paid', updated_at: new Date().toISOString() })
          .eq('id', appointmentId);
        if (apptErr) console.error('Erro ao confirmar agendamento:', apptErr);
        else {
          console.log(`✅ Agendamento ${appointmentId} confirmado`);
          confirmedAppointmentId = appointmentId;
        }
      } else if (internalStatus === 'rejected' || internalStatus === 'cancelled') {
        await supabase
          .from('appointments')
          .update({ status: 'cancelled', payment_status: internalStatus, updated_at: new Date().toISOString() })
          .eq('id', appointmentId);
        console.log(`❌ Agendamento ${appointmentId} cancelado — ${internalStatus}`);
      }
    } else {
      // Fallback: buscar appointment vinculado ao payment via booking_id
      const { data: payment } = await supabase
        .from('payments')
        .select('booking_id')
        .eq('id', internalPaymentId)
        .single();

      if (payment?.booking_id && internalStatus === 'approved') {
        await supabase
          .from('appointments')
          .update({ status: 'confirmed', payment_status: 'paid', updated_at: new Date().toISOString() })
          .eq('id', payment.booking_id);
        console.log(`✅ Agendamento ${payment.booking_id} confirmado via fallback (booking_id)`);
        confirmedAppointmentId = payment.booking_id;
      }
    }

    // Disparar confirmação WhatsApp via n8n após pagamento aprovado
    if (confirmedAppointmentId && internalStatus === 'approved') {
      await triggerWhatsAppConfirmation(confirmedAppointmentId);
    }
  } catch (err: any) {
    console.error('Erro no processamento do webhook:', err.message, err.stack);
  }
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  // Ler body antes de qualquer await
  const body = await req.text();
  console.log('📩 Webhook MP recebido:', body.substring(0, 300));

  // Capturar URL e headers antes de responder (req pode ser consumido)
  const reqUrl = req.url;
  const reqHeaders = req.headers;

  // Processar em background — responder 200 imediatamente
  const processing = processWebhook(reqUrl, reqHeaders, body);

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
