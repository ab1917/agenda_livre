// Supabase Edge Function para monitorar transações de pagamento
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4';

// Tipos
interface PaymentLog {
  payment_id: string;
  event_type: string;
  details: any;
  created_at: string;
}

// Função para registrar evento de pagamento
async function logPaymentEvent(
  supabase: any,
  paymentId: string,
  eventType: string,
  details: any
): Promise<string | null> {
  try {
    // Criar registro de log
    const { data, error } = await supabase
      .from('payment_logs')
      .insert([{
        payment_id: paymentId,
        event_type: eventType,
        details,
        created_at: new Date().toISOString()
      }])
      .select('id')
      .single();
      
    if (error) {
      console.error('Erro ao registrar evento de pagamento:', error);
      return null;
    }
    
    return data.id;
  } catch (error) {
    console.error('Erro ao registrar evento de pagamento:', error);
    return null;
  }
}

// Função para verificar pagamentos pendentes
async function checkPendingPayments(supabase: any): Promise<any[]> {
  try {
    // Buscar pagamentos pendentes há mais de 30 minutos
    const thirtyMinutesAgo = new Date();
    thirtyMinutesAgo.setMinutes(thirtyMinutesAgo.getMinutes() - 30);
    
    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .eq('status', 'pending')
      .lt('created_at', thirtyMinutesAgo.toISOString())
      .order('created_at', { ascending: true });
      
    if (error) {
      console.error('Erro ao buscar pagamentos pendentes:', error);
      return [];
    }
    
    return data || [];
  } catch (error) {
    console.error('Erro ao buscar pagamentos pendentes:', error);
    return [];
  }
}

// Função para verificar status de pagamento
async function checkPaymentStatus(
  supabase: any,
  payment: any
): Promise<boolean> {
  try {
    // Buscar configurações do provedor
    const { data: settings, error: settingsError } = await supabase
      .from('payment_settings')
      .select('*')
      .eq('provider', payment.provider)
      .eq('is_active', true)
      .single();
      
    if (settingsError) {
      console.error('Erro ao buscar configurações do provedor:', settingsError);
      return false;
    }
    
    // Verificar status de acordo com o provedor
    if (payment.provider === 'pagbank') {
      // Verificar status no PagBank
      if (!payment.external_payment_id) {
        console.log('Pagamento sem ID externo, não é possível verificar status');
        return false;
      }
      
      const response = await fetch(`https://api.pagseguro.com/charges/${payment.external_payment_id}`, {
        headers: {
          'Authorization': `Bearer ${settings.access_token}`,
          'Content-Type': 'application/json',
          'x-api-version': '4.0'
        }
      });
      
      if (!response.ok) {
        console.error('Erro ao verificar status no PagBank:', response.status);
        return false;
      }
      
      const data = await response.json();
      
      // Mapear status do PagBank para nosso sistema
      let status = 'pending';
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
      }
      
      // Atualizar status do pagamento
      if (status !== payment.status) {
        const { error: updateError } = await supabase
          .from('payments')
          .update({
            status,
            webhook_data: data,
            updated_at: new Date().toISOString()
          })
          .eq('id', payment.id);
          
        if (updateError) {
          console.error('Erro ao atualizar status do pagamento:', updateError);
          return false;
        }
        
        // Registrar evento
        await logPaymentEvent(supabase, payment.id, 'status_updated', {
          old_status: payment.status,
          new_status: status,
          source: 'monitor'
        });
        
        // Sincronizar status com agendamento
        if (payment.appointment_id) {
          await supabase.functions.invoke('sync-payment-status', {
            body: { paymentId: payment.id }
          });
        }
        
        return true;
      }
    } else if (payment.provider === 'mercadopago') {
      // Verificar status no Mercado Pago
      if (!payment.external_payment_id) {
        console.log('Pagamento sem ID externo, não é possível verificar status');
        return false;
      }
      
      const response = await fetch(`https://api.mercadopago.com/v1/payments/${payment.external_payment_id}`, {
        headers: {
          'Authorization': `Bearer ${settings.access_token}`
        }
      });
      
      if (!response.ok) {
        console.error('Erro ao verificar status no Mercado Pago:', response.status);
        return false;
      }
      
      const data = await response.json();
      
      // Mapear status do Mercado Pago para nosso sistema
      let status = 'pending';
      switch (data.status) {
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
      }
      
      // Atualizar status do pagamento
      if (status !== payment.status) {
        const { error: updateError } = await supabase
          .from('payments')
          .update({
            status,
            webhook_data: data,
            updated_at: new Date().toISOString()
          })
          .eq('id', payment.id);
          
        if (updateError) {
          console.error('Erro ao atualizar status do pagamento:', updateError);
          return false;
        }
        
        // Registrar evento
        await logPaymentEvent(supabase, payment.id, 'status_updated', {
          old_status: payment.status,
          new_status: status,
          source: 'monitor'
        });
        
        // Sincronizar status com agendamento
        if (payment.appointment_id) {
          await supabase.functions.invoke('sync-payment-status', {
            body: { paymentId: payment.id }
          });
        }
        
        return true;
      }
    }
    
    return false;
  } catch (error) {
    console.error('Erro ao verificar status do pagamento:', error);
    return false;
  }
}

// Função para verificar webhooks não processados
async function checkUnprocessedWebhooks(supabase: any): Promise<any[]> {
  try {
    // Buscar webhooks não processados
    const { data, error } = await supabase
      .from('payment_webhooks')
      .select('*')
      .eq('processed', false)
      .order('created_at', { ascending: true })
      .limit(10);
      
    if (error) {
      console.error('Erro ao buscar webhooks não processados:', error);
      return [];
    }
    
    return data || [];
  } catch (error) {
    console.error('Erro ao buscar webhooks não processados:', error);
    return [];
  }
}

// Função para reprocessar webhook
async function reprocessWebhook(
  supabase: any,
  webhook: any
): Promise<boolean> {
  try {
    // Chamar função de webhook
    const { error } = await supabase.functions.invoke('payment-webhook', {
      body: {
        provider: webhook.provider,
        data: webhook.webhook_data
      }
    });
    
    if (error) {
      console.error('Erro ao reprocessar webhook:', error);
      return false;
    }
    
    // Atualizar webhook
    const { error: updateError } = await supabase
      .from('payment_webhooks')
      .update({
        processed: true,
        error_message: null
      })
      .eq('id', webhook.id);
      
    if (updateError) {
      console.error('Erro ao atualizar webhook:', updateError);
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('Erro ao reprocessar webhook:', error);
    return false;
  }
}

// Função principal
serve(async (req: Request) => {
  try {
    // Inicializar cliente Supabase
    const supabaseUrl = Deno.env.get('SUPABASE_URL') as string;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') as string;
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // Verificar método
    if (req.method !== 'POST' && req.method !== 'GET') {
      return new Response(
        JSON.stringify({ success: false, message: 'Método não permitido' }),
        { status: 405, headers: { 'Content-Type': 'application/json' } }
      );
    }
    
    // Verificar se é uma requisição para registrar evento
    if (req.method === 'POST') {
      const { paymentId, eventType, details } = await req.json();
      
      if (!paymentId || !eventType) {
        return new Response(
          JSON.stringify({ success: false, message: 'Parâmetros inválidos' }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
      
      const logId = await logPaymentEvent(supabase, paymentId, eventType, details);
      
      return new Response(
        JSON.stringify({ success: !!logId, logId }),
        { status: !!logId ? 200 : 500, headers: { 'Content-Type': 'application/json' } }
      );
    }
    
    // Verificar pagamentos pendentes
    const pendingPayments = await checkPendingPayments(supabase);
    const pendingResults = [];
    
    for (const payment of pendingPayments) {
      const updated = await checkPaymentStatus(supabase, payment);
      pendingResults.push({
        paymentId: payment.id,
        updated
      });
    }
    
    // Verificar webhooks não processados
    const unprocessedWebhooks = await checkUnprocessedWebhooks(supabase);
    const webhookResults = [];
    
    for (const webhook of unprocessedWebhooks) {
      const processed = await reprocessWebhook(supabase, webhook);
      webhookResults.push({
        webhookId: webhook.id,
        processed
      });
    }
    
    return new Response(
      JSON.stringify({
        success: true,
        pendingPayments: {
          count: pendingPayments.length,
          updated: pendingResults.filter(r => r.updated).length,
          results: pendingResults
        },
        unprocessedWebhooks: {
          count: unprocessedWebhooks.length,
          processed: webhookResults.filter(r => r.processed).length,
          results: webhookResults
        }
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Erro ao monitorar pagamentos:', error);
    
    return new Response(
      JSON.stringify({ success: false, message: `Erro interno: ${error.message}` }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
});