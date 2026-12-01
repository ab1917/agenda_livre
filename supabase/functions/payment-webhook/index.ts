// Supabase Edge Function para processar webhooks de pagamento
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4';

// Tipos
type PaymentProvider = 'pagbank' | 'mercadopago';
type PaymentStatus = 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded';

interface WebhookData {
  provider: PaymentProvider;
  paymentId?: string;
  data: any;
}

// Função para validar assinatura do PagBank
async function validatePagBankSignature(
  signature: string,
  payload: string,
  webhookSecret: string
): Promise<boolean> {
  try {
    const encoder = new TextEncoder();
    const data = encoder.encode(payload);
    const key = encoder.encode(webhookSecret);
    
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      key,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign', 'verify']
    );
    
    const signatureBytes = hexToBytes(signature);
    
    return await crypto.subtle.verify(
      'HMAC',
      cryptoKey,
      signatureBytes,
      data
    );
  } catch (error) {
    console.error('Erro ao validar assinatura PagBank:', error);
    return false;
  }
}

// Função auxiliar para converter hex para bytes
function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return bytes;
}

// Função para processar webhook do PagBank
async function processPagBankWebhook(
  data: any,
  supabase: any
): Promise<{ success: boolean; message: string }> {
  try {
    // Extrair dados relevantes
    const externalPaymentId = data.id || data.reference_id;
    let status: PaymentStatus = 'pending';
    
    // Mapear status do PagBank para nosso sistema
    switch (data.status) {
      case 'PAID':
      case 'AVAILABLE':
        status = 'paid';
        break;
      case 'DECLINED':
      case 'CANCELED':
        status = 'cancelled';
        break;
      case 'EXPIRED':
        status = 'failed';
        break;
      default:
        status = 'pending';
    }
    
    // Buscar pagamento pelo ID externo ou reference_id
    const { data: payment, error: paymentError } = await supabase
      .from('payments')
      .select('id')
      .eq('external_payment_id', externalPaymentId)
      .single();
      
    if (paymentError) {
      // Tentar buscar pelo reference_id (que pode ser nosso payment_id)
      const { data: paymentByRef, error: refError } = await supabase
        .from('payments')
        .select('id')
        .eq('id', data.reference_id)
        .single();
        
      if (refError) {
        throw new Error(`Pagamento não encontrado: ${externalPaymentId}`);
      }
      
      // Atualizar pagamento
      const { error: updateError } = await supabase
        .from('payments')
        .update({
          status,
          external_payment_id: externalPaymentId,
          webhook_data: data
        })
        .eq('id', paymentByRef.id);
        
      if (updateError) {
        throw updateError;
      }
      
      return { success: true, message: `Pagamento ${paymentByRef.id} atualizado para ${status}` };
    }
    
    // Atualizar pagamento
    const { error: updateError } = await supabase
      .from('payments')
      .update({
        status,
        webhook_data: data
      })
      .eq('id', payment.id);
      
    if (updateError) {
      throw updateError;
    }
    
    return { success: true, message: `Pagamento ${payment.id} atualizado para ${status}` };
  } catch (error) {
    console.error('Erro ao processar webhook PagBank:', error);
    return { success: false, message: `Erro: ${error.message}` };
  }
}

// Função para processar webhook do Mercado Pago
async function processMercadoPagoWebhook(
  data: any,
  supabase: any
): Promise<{ success: boolean; message: string }> {
  try {
    // Mercado Pago envia apenas o ID do pagamento, precisamos buscar os detalhes
    const paymentId = data.data?.id;
    
    if (!paymentId) {
      throw new Error('ID do pagamento não encontrado no webhook');
    }
    
    // Buscar configurações do Mercado Pago
    const { data: settings, error: settingsError } = await supabase
      .from('payment_settings')
      .select('access_token')
      .eq('provider', 'mercadopago')
      .eq('is_active', true)
      .single();
      
    if (settingsError) {
      throw new Error('Configurações do Mercado Pago não encontradas');
    }
    
    // Buscar detalhes do pagamento na API do Mercado Pago
    const mpResponse = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
      headers: {
        'Authorization': `Bearer ${settings.access_token}`
      }
    });
    
    if (!mpResponse.ok) {
      throw new Error(`Erro ao buscar pagamento no Mercado Pago: ${mpResponse.status}`);
    }
    
    const paymentDetails = await mpResponse.json();
    
    // Mapear status do Mercado Pago para nosso sistema
    let status: PaymentStatus = 'pending';
    switch (paymentDetails.status) {
      case 'approved':
        status = 'paid';
        break;
      case 'rejected':
      case 'cancelled':
        status = 'cancelled';
        break;
      case 'refunded':
        status = 'refunded';
        break;
      case 'charged_back':
        status = 'failed';
        break;
      default:
        status = 'pending';
    }
    
    // Buscar pagamento pelo external_reference (que é nosso payment_id)
    const { data: payment, error: paymentError } = await supabase
      .from('payments')
      .select('id')
      .eq('id', paymentDetails.external_reference)
      .single();
      
    if (paymentError) {
      throw new Error(`Pagamento não encontrado: ${paymentDetails.external_reference}`);
    }
    
    // Atualizar pagamento
    const { error: updateError } = await supabase
      .from('payments')
      .update({
        status,
        external_payment_id: paymentId,
        webhook_data: paymentDetails
      })
      .eq('id', payment.id);
      
    if (updateError) {
      throw updateError;
    }
    
    return { success: true, message: `Pagamento ${payment.id} atualizado para ${status}` };
  } catch (error) {
    console.error('Erro ao processar webhook Mercado Pago:', error);
    return { success: false, message: `Erro: ${error.message}` };
  }
}

// Função principal para processar webhooks
serve(async (req: Request) => {
  try {
    // Inicializar cliente Supabase
    const supabaseUrl = Deno.env.get('SUPABASE_URL') as string;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') as string;
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // Extrair parâmetros da URL
    const url = new URL(req.url);
    const provider = url.searchParams.get('provider') as PaymentProvider;
    const paymentId = url.searchParams.get('payment_id');
    
    if (!provider) {
      return new Response(
        JSON.stringify({ success: false, message: 'Provedor não especificado' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }
    
    // Ler corpo da requisição
    const body = await req.text();
    let data: any;
    
    try {
      data = JSON.parse(body);
    } catch (e) {
      return new Response(
        JSON.stringify({ success: false, message: 'Corpo da requisição inválido' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }
    
    // Registrar webhook recebido
    const { data: webhookRecord, error: webhookError } = await supabase
      .from('payment_webhooks')
      .insert([{
        provider,
        webhook_data: data
      }])
      .select('id')
      .single();
      
    if (webhookError) {
      console.error('Erro ao registrar webhook:', webhookError);
    }
    
    // Processar webhook de acordo com o provedor
    let result: { success: boolean; message: string };
    
    switch (provider) {
      case 'pagbank':
        result = await processPagBankWebhook(data, supabase);
        break;
      case 'mercadopago':
        result = await processMercadoPagoWebhook(data, supabase);
        break;
      default:
        result = { success: false, message: `Provedor não suportado: ${provider}` };
    }
    
    // Atualizar registro do webhook
    if (webhookRecord) {
      await supabase
        .from('payment_webhooks')
        .update({
          processed: result.success,
          error_message: result.success ? null : result.message
        })
        .eq('id', webhookRecord.id);
    }
    
    // Retornar resposta
    return new Response(
      JSON.stringify(result),
      { status: result.success ? 200 : 400, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Erro ao processar webhook:', error);
    
    return new Response(
      JSON.stringify({ success: false, message: `Erro interno: ${error.message}` }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
});