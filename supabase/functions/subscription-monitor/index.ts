import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@14.25.0?target=deno";

const STRIPE_SECRET_KEY = Deno.env.get("STRIPE_SECRET_KEY") || "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

const stripe = new Stripe(STRIPE_SECRET_KEY, {
  apiVersion: "2023-10-16",
  httpClient: Stripe.createFetchHttpClient(),
});

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// Função para sincronizar assinatura com Stripe
async function syncSubscriptionWithStripe(subscriptionId: string) {
  try {
    console.log(`Sincronizando assinatura: ${subscriptionId}`);
    
    // Buscar assinatura no banco
    const { data: dbSubscription, error: dbError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('stripe_subscription_id', subscriptionId)
      .single();
    
    if (dbError || !dbSubscription) {
      console.error('Assinatura não encontrada no banco:', dbError);
      return false;
    }
    
    // Buscar assinatura no Stripe
    const stripeSubscription = await stripe.subscriptions.retrieve(subscriptionId);
    
    // Verificar se há diferenças
    const currentPeriodStart = new Date(stripeSubscription.current_period_start * 1000);
    const currentPeriodEnd = new Date(stripeSubscription.current_period_end * 1000);
    const dbPeriodStart = new Date(dbSubscription.current_period_start);
    const dbPeriodEnd = new Date(dbSubscription.current_period_end);
    
    const needsUpdate = 
      stripeSubscription.status !== dbSubscription.status ||
      currentPeriodStart.getTime() !== dbPeriodStart.getTime() ||
      currentPeriodEnd.getTime() !== dbPeriodEnd.getTime() ||
      stripeSubscription.cancel_at_period_end !== dbSubscription.cancel_at_period_end;
    
    if (needsUpdate) {
      console.log(`Atualizando assinatura ${subscriptionId} com dados do Stripe`);
      
      const { error: updateError } = await supabase
        .from('subscriptions')
        .update({
          status: stripeSubscription.status,
          current_period_start: currentPeriodStart.toISOString(),
          current_period_end: currentPeriodEnd.toISOString(),
          next_billing_date: stripeSubscription.cancel_at_period_end ? null : currentPeriodEnd.toISOString(),
          cancel_at_period_end: stripeSubscription.cancel_at_period_end,
          auto_renewal: !stripeSubscription.cancel_at_period_end,
          canceled_at: stripeSubscription.canceled_at ? new Date(stripeSubscription.canceled_at * 1000).toISOString() : null,
          updated_at: new Date().toISOString()
        })
        .eq('id', dbSubscription.id);
      
      if (updateError) {
        console.error('Erro ao atualizar assinatura:', updateError);
        return false;
      }
      
      console.log(`Assinatura ${subscriptionId} sincronizada com sucesso`);
    } else {
      console.log(`Assinatura ${subscriptionId} já está sincronizada`);
    }
    
    return true;
  } catch (error) {
    console.error(`Erro ao sincronizar assinatura ${subscriptionId}:`, error);
    return false;
  }
}

// Função para verificar assinaturas que precisam de renovação
async function checkSubscriptionsForRenewal() {
  try {
    console.log('Verificando assinaturas para renovação...');
    
    const { data: subscriptions, error } = await supabase.rpc('check_subscriptions_for_renewal');
    
    if (error) {
      console.error('Erro ao buscar assinaturas para renovação:', error);
      return { success: false, error: error.message };
    }
    
    console.log(`Encontradas ${subscriptions?.length || 0} assinaturas para verificação`);
    
    const results = {
      checked: 0,
      synced: 0,
      errors: 0
    };
    
    if (subscriptions && subscriptions.length > 0) {
      for (const subscription of subscriptions) {
        results.checked++;
        
        if (subscription.stripe_subscription_id) {
          const syncResult = await syncSubscriptionWithStripe(subscription.stripe_subscription_id);
          if (syncResult) {
            results.synced++;
          } else {
            results.errors++;
          }
        }
        
        // Pequena pausa entre verificações para evitar rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
    
    console.log('Verificação concluída:', results);
    return { success: true, results };
  } catch (error) {
    console.error('Erro na verificação de renovações:', error);
    return { success: false, error: error.message };
  }
}

// Função para processar assinaturas em período de carência
async function processGracePeriodSubscriptions() {
  try {
    console.log('Processando assinaturas em período de carência...');
    
    // Buscar assinaturas que passaram do período de carência
    const { data: expiredSubscriptions, error } = await supabase
      .from('subscriptions')
      .select('id, user_id, stripe_subscription_id, grace_period_end')
      .eq('status', 'past_due')
      .not('grace_period_end', 'is', null)
      .lt('grace_period_end', new Date().toISOString());
    
    if (error) {
      console.error('Erro ao buscar assinaturas expiradas:', error);
      return { success: false, error: error.message };
    }
    
    console.log(`Encontradas ${expiredSubscriptions?.length || 0} assinaturas expiradas`);
    
    const results = {
      processed: 0,
      canceled: 0,
      errors: 0
    };
    
    if (expiredSubscriptions && expiredSubscriptions.length > 0) {
      for (const subscription of expiredSubscriptions) {
        results.processed++;
        
        try {
          // Cancelar assinatura que passou do período de carência
          const { data: cancelResult, error: cancelError } = await supabase.rpc('cancel_subscription', {
            p_subscription_id: subscription.id,
            p_cancel_immediately: true,
            p_reason: 'Expired grace period - payment failed'
          });
          
          if (cancelError) {
            console.error(`Erro ao cancelar assinatura ${subscription.id}:`, cancelError);
            results.errors++;
          } else {
            console.log(`Assinatura ${subscription.id} cancelada por expiração do período de carência`);
            results.canceled++;
            
            // Cancelar também no Stripe se ainda estiver ativa
            if (subscription.stripe_subscription_id) {
              try {
                await stripe.subscriptions.cancel(subscription.stripe_subscription_id);
                console.log(`Assinatura ${subscription.stripe_subscription_id} cancelada no Stripe`);
              } catch (stripeError) {
                console.error(`Erro ao cancelar no Stripe:`, stripeError);
              }
            }
          }
        } catch (error) {
          console.error(`Erro ao processar assinatura ${subscription.id}:`, error);
          results.errors++;
        }
      }
    }
    
    console.log('Processamento de período de carência concluído:', results);
    return { success: true, results };
  } catch (error) {
    console.error('Erro no processamento de período de carência:', error);
    return { success: false, error: error.message };
  }
}

// Função para gerar relatório de assinaturas
async function generateSubscriptionReport() {
  try {
    console.log('Gerando relatório de assinaturas...');
    
    // Estatísticas gerais
    const { data: stats, error: statsError } = await supabase
      .from('subscriptions')
      .select('status, plan_id, billing_period')
      .neq('status', 'canceled');
    
    if (statsError) {
      console.error('Erro ao buscar estatísticas:', statsError);
      return { success: false, error: statsError.message };
    }
    
    // Contar por status
    const statusCounts = stats?.reduce((acc: any, sub: any) => {
      acc[sub.status] = (acc[sub.status] || 0) + 1;
      return acc;
    }, {}) || {};
    
    // Contar por período de cobrança
    const billingCounts = stats?.reduce((acc: any, sub: any) => {
      acc[sub.billing_period] = (acc[sub.billing_period] || 0) + 1;
      return acc;
    }, {}) || {};
    
    // Buscar pagamentos recentes (últimos 30 dias)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const { data: recentPayments, error: paymentsError } = await supabase
      .from('payment_history')
      .select('amount, currency, status')
      .gte('created_at', thirtyDaysAgo.toISOString());
    
    if (paymentsError) {
      console.error('Erro ao buscar pagamentos recentes:', paymentsError);
    }
    
    // Calcular receita dos últimos 30 dias
    const revenue = recentPayments?.reduce((total: number, payment: any) => {
      if (payment.status === 'succeeded') {
        return total + payment.amount;
      }
      return total;
    }, 0) || 0;
    
    const report = {
      timestamp: new Date().toISOString(),
      total_active_subscriptions: stats?.length || 0,
      status_breakdown: statusCounts,
      billing_period_breakdown: billingCounts,
      last_30_days: {
        total_payments: recentPayments?.length || 0,
        successful_payments: recentPayments?.filter((p: any) => p.status === 'succeeded').length || 0,
        total_revenue: revenue,
        currency: 'BRL'
      }
    };
    
    console.log('Relatório gerado:', report);
    return { success: true, report };
  } catch (error) {
    console.error('Erro ao gerar relatório:', error);
    return { success: false, error: error.message };
  }
}

serve(async (req: Request) => {
  try {
    const url = new URL(req.url);
    const action = url.searchParams.get('action') || 'check';
    
    console.log(`Ação solicitada: ${action}`);
    
    let result;
    
    switch (action) {
      case 'check':
        result = await checkSubscriptionsForRenewal();
        break;
      case 'grace':
        result = await processGracePeriodSubscriptions();
        break;
      case 'report':
        result = await generateSubscriptionReport();
        break;
      case 'sync':
        const subscriptionId = url.searchParams.get('subscription_id');
        if (!subscriptionId) {
          return new Response(
            JSON.stringify({ success: false, error: 'subscription_id é obrigatório para sync' }),
            { headers: { "Content-Type": "application/json" }, status: 400 }
          );
        }
        const syncResult = await syncSubscriptionWithStripe(subscriptionId);
        result = { success: syncResult };
        break;
      default:
        return new Response(
          JSON.stringify({ success: false, error: 'Ação não reconhecida. Use: check, grace, report, ou sync' }),
          { headers: { "Content-Type": "application/json" }, status: 400 }
        );
    }
    
    return new Response(JSON.stringify(result), {
      headers: { "Content-Type": "application/json" },
      status: result.success ? 200 : 500,
    });
  } catch (error) {
    console.error('Erro no monitor de assinaturas:', error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { headers: { "Content-Type": "application/json" }, status: 500 }
    );
  }
});