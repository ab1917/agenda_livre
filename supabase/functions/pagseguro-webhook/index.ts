import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-api-key',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE'
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// Função para processar pagamento aprovado
async function handlePaymentApproved(paymentData: any, professionalId: string) {
  try {
    console.log('Processando pagamento aprovado PagSeguro:', paymentData.id);
    
    // Buscar o pagamento no banco de dados
    const { data: payment, error: paymentError } = await supabase
      .from('payments')
      .select('*')
      .eq('provider_payment_id', paymentData.id)
      .eq('professional_id', professionalId)
      .single();
    
    if (paymentError || !payment) {
      console.error('Erro ao buscar pagamento:', paymentError);
      return;
    }
    
    // Atualizar status do pagamento
    const { error: updatePaymentError } = await supabase
      .from('payments')
      .update({ 
        status: 'paid',
        provider_data: paymentData,
        updated_at: new Date().toISOString()
      })
      .eq('id', payment.id);
    
    if (updatePaymentError) {
      console.error('Erro ao atualizar pagamento:', updatePaymentError);
      return;
    }
    
    // Se houver booking_id, atualizar o agendamento
    if (payment.booking_id) {
      const { error: updateBookingError } = await supabase
        .from('appointments')
        .update({ 
          status: 'confirmed',
          payment_status: 'paid',
          updated_at: new Date().toISOString()
        })
        .eq('id', payment.booking_id);
      
      if (updateBookingError) {
        console.error('Erro ao atualizar agendamento:', updateBookingError);
      }
    }
    
    console.log(`Pagamento PagSeguro processado com sucesso: ${payment.id}`);
  } catch (error) {
    console.error('Erro ao processar pagamento aprovado:', error);
  }
}

// Função para processar pagamento rejeitado
async function handlePaymentRejected(paymentData: any, professionalId: string) {
  try {
    console.log('Processando pagamento rejeitado PagSeguro:', paymentData.id);
    
    // Buscar o pagamento no banco de dados
    const { data: payment, error: paymentError } = await supabase
      .from('payments')
      .select('*')
      .eq('provider_payment_id', paymentData.id)
      .eq('professional_id', professionalId)
      .single();
    
    if (paymentError || !payment) {
      console.error('Erro ao buscar pagamento:', paymentError);
      return;
    }
    
    // Atualizar status do pagamento
    const { error: updatePaymentError } = await supabase
      .from('payments')
      .update({ 
        status: 'failed',
        provider_data: paymentData,
        updated_at: new Date().toISOString()
      })
      .eq('id', payment.id);
    
    if (updatePaymentError) {
      console.error('Erro ao atualizar pagamento:', updatePaymentError);
      return;
    }
    
    // Se houver booking_id, atualizar o agendamento
    if (payment.booking_id) {
      const { error: updateBookingError } = await supabase
        .from('appointments')
        .update({ 
          status: 'cancelled',
          payment_status: 'failed',
          updated_at: new Date().toISOString()
        })
        .eq('id', payment.booking_id);
      
      if (updateBookingError) {
        console.error('Erro ao atualizar agendamento:', updateBookingError);
      }
    }
    
    console.log(`Pagamento PagSeguro rejeitado processado: ${payment.id}`);
  } catch (error) {
    console.error('Erro ao processar pagamento rejeitado:', error);
  }
}

// Função para processar estorno
async function handlePaymentRefunded(paymentData: any, professionalId: string) {
  try {
    console.log('Processando estorno PagSeguro:', paymentData.id);
    
    // Buscar o pagamento no banco de dados
    const { data: payment, error: paymentError } = await supabase
      .from('payments')
      .select('*')
      .eq('provider_payment_id', paymentData.id)
      .eq('professional_id', professionalId)
      .single();
    
    if (paymentError || !payment) {
      console.error('Erro ao buscar pagamento:', paymentError);
      return;
    }
    
    // Atualizar status do pagamento
    const { error: updatePaymentError } = await supabase
      .from('payments')
      .update({ 
        status: 'refunded',
        provider_data: paymentData,
        updated_at: new Date().toISOString()
      })
      .eq('id', payment.id);
    
    if (updatePaymentError) {
      console.error('Erro ao atualizar pagamento:', updatePaymentError);
      return;
    }
    
    // Se houver booking_id, atualizar o agendamento
    if (payment.booking_id) {
      const { error: updateBookingError } = await supabase
        .from('appointments')
        .update({ 
          status: 'cancelled',
          payment_status: 'refunded',
          updated_at: new Date().toISOString()
        })
        .eq('id', payment.booking_id);
      
      if (updateBookingError) {
        console.error('Erro ao atualizar agendamento:', updateBookingError);
      }
    }
    
    console.log(`Estorno PagSeguro processado: ${payment.id}`);
  } catch (error) {
    console.error('Erro ao processar estorno:', error);
  }
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.text();
    const contentType = req.headers.get('content-type') || '';
    
    console.log('PagSeguro Webhook recebido:', body);
    console.log('Content-Type:', contentType);
    
    let event;
    
    // PagSeguro pode enviar dados como JSON ou form-urlencoded
    if (contentType.includes('application/json')) {
      try {
        event = JSON.parse(body);
      } catch (err) {
        console.error('Erro ao fazer parse do JSON:', err);
        return new Response('Invalid JSON', { status: 400 });
      }
    } else if (contentType.includes('application/x-www-form-urlencoded')) {
      // Parse form data
      const params = new URLSearchParams(body);
      event = Object.fromEntries(params.entries());
    } else {
      console.error('Content-Type não suportado:', contentType);
      return new Response('Unsupported content type', { status: 400 });
    }
    
    // Extrair professional_id da URL
    const url = new URL(req.url);
    const professionalId = url.searchParams.get('professional_id');
    
    if (!professionalId) {
      console.error('professional_id não fornecido');
      return new Response('professional_id required', { status: 400 });
    }
    
    // Buscar configurações de pagamento do profissional
    const { data: paymentSettings, error: settingsError } = await supabase
      .from('payment_settings')
      .select('webhook_url, access_token')
      .eq('professional_id', professionalId)
      .eq('provider', 'pagseguro')
      .single();
    
    if (settingsError || !paymentSettings) {
      console.error('Configurações de pagamento não encontradas:', settingsError);
      return new Response('Payment settings not found', { status: 404 });
    }
    
    console.log(`Evento PagSeguro recebido:`, event);
    
    // Registrar o evento no banco de dados
    const { error: logError } = await supabase.rpc('register_webhook_event', {
      p_event_id: `ps_${event.notificationCode || event.id || Date.now()}_${professionalId}`,
      p_event_type: `pagseguro.${event.notificationType || 'notification'}`,
      p_event_data: {
        ...event,
        professional_id: professionalId,
        provider: 'pagseguro'
      }
    });
    
    if (logError) {
      console.error('Erro ao registrar evento:', logError);
    }
    
    // Determinar se é sandbox ou produção
    const isProduction = !paymentSettings.access_token.includes('sandbox');
    const baseUrl = isProduction 
      ? 'https://api.pagseguro.com' 
      : 'https://sandbox.api.pagseguro.com';
    
    // Processar notificação do PagSeguro
    if (event.notificationCode || event.id) {
      const notificationCode = event.notificationCode || event.id;
      
      try {
        // Buscar detalhes da transação via API do PagSeguro
        let transactionUrl;
        
        if (event.notificationType === 'transaction') {
          // Notificação de transação (modelo antigo)
          transactionUrl = `${baseUrl}/v3/transactions/notifications/${notificationCode}`;
        } else {
          // Notificação de pedido (modelo novo)
          transactionUrl = `${baseUrl}/orders/${notificationCode}`;
        }
        
        const transactionResponse = await fetch(transactionUrl, {
          headers: {
            'Authorization': `Bearer ${paymentSettings.access_token}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          }
        });
        
        if (!transactionResponse.ok) {
          throw new Error(`Erro ao buscar transação: ${transactionResponse.status}`);
        }
        
        const transactionData = await transactionResponse.json();
        
        // Processar eventos específicos baseados no status
        const status = transactionData.status || transactionData.payment_status;
        
        switch (status) {
          case 'PAID':
          case 'paid':
          case 'approved':
            await handlePaymentApproved(transactionData, professionalId);
            break;
          case 'DECLINED':
          case 'declined':
          case 'rejected':
          case 'CANCELLED':
          case 'cancelled':
            await handlePaymentRejected(transactionData, professionalId);
            break;
          case 'REFUNDED':
          case 'refunded':
            await handlePaymentRefunded(transactionData, professionalId);
            break;
          default:
            console.log(`Status de pagamento PagSeguro não processado: ${status}`);
        }
      } catch (error) {
        console.error('Erro ao buscar detalhes da transação PagSeguro:', error);
        return new Response('Error fetching transaction details', { status: 500 });
      }
    } else {
      console.log('Notificação PagSeguro sem código de notificação');
    }
    
    return new Response(JSON.stringify({ received: true }), {
      headers: { 
        "Content-Type": "application/json",
        ...corsHeaders
      },
      status: 200,
    });
  } catch (err) {
    console.error(`Erro no webhook PagSeguro: ${err.message}`);
    return new Response(`Erro no webhook: ${err.message}`, { 
      status: 500,
      headers: corsHeaders
    });
  }
});
