import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// API PagBank — usa sandbox se PAGBANK_SANDBOX=true
const PB_API_URL = Deno.env.get("PAGBANK_SANDBOX") === "true"
  ? "https://sandbox.api.pagseguro.com"
  : "https://api.pagseguro.com";

async function callPagBank(token: string, endpoint: string, payload: any): Promise<{ status: number; data: any }> {
  const res = await fetch(`${PB_API_URL}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  try {
    return { status: res.status, data: JSON.parse(text) };
  } catch {
    console.error('Resposta não-JSON do PagBank:', text.substring(0, 300));
    return { status: 500, data: { error: 'Resposta inválida da API PagBank', raw: text.substring(0, 200) } };
  }
}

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
      clientName,
      clientEmail,
      clientPhone,
    } = await req.json();

    if (!professionalId || !amount || !paymentMethod) {
      return json({ error: 'professionalId, amount e paymentMethod são obrigatórios' }, 400);
    }

    // Normalizar paymentMethod para valores aceitos pela constraint
    const normalizedMethod = paymentMethod === 'credit_card' ? 'credit_card'
      : paymentMethod === 'pix' ? 'pix'
      : paymentMethod === 'boleto' ? 'boleto'
      : 'pix'; // fallback seguro

    console.log(`💳 paymentMethod recebido: "${paymentMethod}" → normalizado: "${normalizedMethod}"`);

    // 1. Buscar token do prestador
    const { data: settings, error: settingsError } = await supabase
      .from('payment_settings')
      .select('access_token, accepts_pix, accepts_credit_card, accepts_cash')
      .eq('professional_id', professionalId)
      .eq('provider', 'pagbank')
      .eq('is_active', true)
      .single();

    if (settingsError || !settings?.access_token) {
      console.error('Configurações PagBank não encontradas:', settingsError);
      return json({ error: 'PagBank não configurado para este profissional. Configure em Configurações de Pagamento.' }, 404);
    }

    // 2. Criar registro interno
    const { data: paymentRecord, error: insertError } = await supabase
      .from('payments')
      .insert({
        professional_id: professionalId,
        booking_id: appointmentId || null,
        provider: 'pagbank',
        amount: Number(amount),
        payment_method: normalizedMethod,
        installments: 1,
        client_name: clientName || '',
        client_email: clientEmail || '',
        client_phone: clientPhone || '',
        status: 'pending',
      })
      .select('id')
      .single();

    if (insertError || !paymentRecord) {
      console.error('Erro ao criar registro de pagamento:', JSON.stringify(insertError));
      return json({ error: `Erro ao criar registro de pagamento: ${insertError?.message || 'desconhecido'}` }, 500);
    }

    const internalPaymentId = paymentRecord.id;
    const notificationUrl = `${SUPABASE_URL}/functions/v1/pagbank-webhook?professional_id=${professionalId}`;
    const amountCents = Math.round(Number(amount) * 100);

    // 3. Montar payload para a API PagBank (/orders)
    const pbPayload: any = {
      reference_id: internalPaymentId,
      customer: {
        name: clientName || 'Cliente',
        email: clientEmail || 'cliente@voceagenda.app',
        tax_id: '00000000000',
      },
      items: [{
        reference_id: internalPaymentId,
        name: (description || 'Agendamento de serviço').substring(0, 64),
        quantity: 1,
        unit_amount: amountCents,
      }],
      notification_urls: [notificationUrl],
    };

    if (normalizedMethod === 'pix') {
      pbPayload.charges = [{
        reference_id: internalPaymentId,
        description: (description || 'Agendamento').substring(0, 64),
        amount: { value: amountCents, currency: 'BRL' },
        payment_method: {
          type: 'PIX',
          pix: {
            expiration_date: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
          },
        },
      }];
    } else {
      pbPayload.charges = [{
        reference_id: internalPaymentId,
        description: (description || 'Agendamento').substring(0, 64),
        amount: { value: amountCents, currency: 'BRL' },
        payment_method: { type: 'CREDIT_CARD', installments: 1, capture: true },
      }];
    }

    console.log('📤 Enviando para PagBank:', JSON.stringify(pbPayload).substring(0, 300));

    const { status: pbStatus, data: pbData } = await callPagBank(settings.access_token, '/orders', pbPayload);

    console.log(`📥 PagBank response ${pbStatus}:`, JSON.stringify(pbData).substring(0, 500));

    if (pbStatus < 200 || pbStatus >= 300) {
      console.error('❌ Erro PagBank API:', pbStatus, JSON.stringify(pbData));
      await supabase.from('payments').update({ status: 'failed' }).eq('id', internalPaymentId);
      const errMsg = pbData.error_messages?.[0]?.description
        || pbData.message
        || pbData.error
        || 'Erro na API do PagBank';
      return json({ error: errMsg, details: pbData }, 400);
    }

    // 4. Salvar provider_payment_id
    const providerPaymentId = pbData.id || '';
    await supabase.from('payments').update({ provider_payment_id: providerPaymentId }).eq('id', internalPaymentId);

    // 5. Extrair dados de resposta
    let qrCode: string | null = null;
    let qrCodeText: string | null = null;
    let paymentLink: string | null = null;

    if (normalizedMethod === 'pix') {
      const charge = pbData.charges?.[0];
      const pixData = charge?.payment_method?.pix;
      qrCodeText = pixData?.qr_code || null;
      qrCode = pixData?.qr_code_image ? `data:image/png;base64,${pixData.qr_code_image}` : null;
    } else {
      paymentLink = pbData.links?.find((l: any) => l.rel === 'PAY')?.href || null;
    }

    return json({ success: true, paymentId: internalPaymentId, providerPaymentId, paymentLink, qrCode, qrCodeText });

  } catch (err: any) {
    console.error('Erro na função pagbank-payment:', err);
    return json({ error: err.message || 'Erro interno' }, 500);
  }
});

function json(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
