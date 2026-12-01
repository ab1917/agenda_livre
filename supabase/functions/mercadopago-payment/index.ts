import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

// Usa service role para poder ler access_token e escrever em payments
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const {
      professionalId,
      appointmentId,
      amount,
      description,
      paymentMethod,
      installments,
      clientName,
      clientEmail,
      clientPhone,
    } = await req.json();

    if (!professionalId || !amount || !paymentMethod) {
      return json({ error: 'professionalId, amount e paymentMethod são obrigatórios' }, 400);
    }

    // ── 1. Buscar credenciais do prestador ──────────────────────────────────
    const { data: settings, error: settingsError } = await supabase
      .from('payment_settings')
      .select('access_token, webhook_url, accepts_pix, accepts_credit_card, max_installments')
      .eq('professional_id', professionalId)
      .eq('provider', 'mercadopago')
      .eq('is_active', true)
      .single();

    if (settingsError || !settings?.access_token) {
      console.error('Configurações MP não encontradas:', settingsError);
      return json({ error: 'Mercado Pago não configurado para este profissional' }, 404);
    }

    // ── 2. Criar registro de pagamento no banco ─────────────────────────────
    const nameParts = (clientName || '').trim().split(' ');
    const firstName = nameParts[0] || 'Cliente';
    const lastName = nameParts.slice(1).join(' ') || firstName;

    const { data: paymentRecord, error: insertError } = await supabase
      .from('payments')
      .insert({
        professional_id: professionalId,
        booking_id: appointmentId || null, // vincula ao appointment se fornecido
        provider: 'mercadopago',
        amount: Number(amount),
        payment_method: paymentMethod,
        installments: installments || 1,
        client_name: clientName || '',
        client_email: clientEmail || '',
        client_phone: clientPhone || '',
        status: 'pending',
      })
      .select('id')
      .single();

    if (insertError || !paymentRecord) {
      console.error('Erro ao criar registro de pagamento:', insertError);
      return json({ error: 'Erro ao criar registro de pagamento' }, 500);
    }

    const internalPaymentId = paymentRecord.id;

    // ── 3. notification_url — sempre aponta para a Edge Function ──────────
    // Não usar settings.webhook_url pois pode estar desatualizado
    const notificationUrl = `${SUPABASE_URL}/functions/v1/mercadopago-webhook?professional_id=${professionalId}`;

    // ── 4. Chamar API do Mercado Pago (AT fica aqui, nunca no browser) ──────
    let mpPayload: any;

    if (paymentMethod === 'pix') {
      mpPayload = {
        transaction_amount: Number(amount),
        description: description || 'Agendamento de serviço',
        payment_method_id: 'pix',
        payer: {
          email: clientEmail || 'cliente@agendalivre.com.br',
          first_name: firstName,
          last_name: lastName,
        },
        external_reference: internalPaymentId,
        metadata: {
          payment_id: internalPaymentId,
          appointment_id: appointmentId || '',
          professional_id: professionalId,
        },
        notification_url: notificationUrl,
      };
    } else {
      // Checkout Pro (preference) para cartão/outros
      mpPayload = {
        items: [{
          id: internalPaymentId,
          title: description || 'Agendamento de serviço',
          quantity: 1,
          unit_price: Number(amount),
          currency_id: 'BRL',
        }],
        payer: {
          name: firstName,
          surname: lastName,
          email: clientEmail || 'cliente@agendalivre.com.br',
        },
        payment_methods: {
          installments: installments || 1,
          excluded_payment_methods: [{ id: 'boleto' }, { id: 'pix' }],
        },
        back_urls: {
          success: `${Deno.env.get('APP_URL') || 'https://agendalivre.ab7digital.com.br'}/booking-success`,
          failure: `${Deno.env.get('APP_URL') || 'https://agendalivre.ab7digital.com.br'}/booking-failure`,
          pending: `${Deno.env.get('APP_URL') || 'https://agendalivre.ab7digital.com.br'}/booking-pending`,
        },
        auto_return: 'approved',
        external_reference: internalPaymentId,
        notification_url: notificationUrl,
        metadata: {
          payment_id: internalPaymentId,
          appointment_id: appointmentId || '',
          professional_id: professionalId,
        },
      };
    }

    const mpEndpoint = paymentMethod === 'pix'
      ? 'https://api.mercadopago.com/v1/payments'
      : 'https://api.mercadopago.com/checkout/preferences';

    const mpRes = await fetch(mpEndpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${settings.access_token}`,
        'Content-Type': 'application/json',
        'X-Idempotency-Key': `${internalPaymentId}-${Date.now()}`,
      },
      body: JSON.stringify(mpPayload),
    });

    const mpData = await mpRes.json();

    if (!mpRes.ok) {
      console.error('❌ Erro MP API:', mpRes.status, JSON.stringify(mpData));
      // Marcar pagamento como falho
      await supabase.from('payments').update({ status: 'failed' }).eq('id', internalPaymentId);
      return json({ error: mpData.message || 'Erro na API do Mercado Pago', details: mpData }, 400);
    }

    // ── 5. Salvar provider_payment_id no registro ───────────────────────────
    const providerPaymentId = String(mpData.id);
    await supabase
      .from('payments')
      .update({ provider_payment_id: providerPaymentId })
      .eq('id', internalPaymentId);

    // ── 6. Montar resposta para o frontend ──────────────────────────────────
    let qrCode: string | null = null;
    let qrCodeText: string | null = null;
    let paymentLink: string | null = null;

    if (paymentMethod === 'pix') {
      const txData = mpData.point_of_interaction?.transaction_data;
      qrCodeText = txData?.qr_code || null;
      qrCode = txData?.qr_code_base64
        ? `data:image/png;base64,${txData.qr_code_base64}`
        : null;
    } else {
      paymentLink = mpData.init_point || null;
    }

    return json({
      success: true,
      paymentId: internalPaymentId,
      providerPaymentId,
      paymentLink,
      qrCode,
      qrCodeText,
    });

  } catch (err: any) {
    console.error('Erro na função mercadopago-payment:', err);
    return json({ error: err.message || 'Erro interno' }, 500);
  }
});

function json(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
