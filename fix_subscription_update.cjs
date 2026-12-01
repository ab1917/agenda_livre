// Script para corrigir mudança de plano não processada automaticamente
const { createClient } = require('@supabase/supabase-js');
const Stripe = require('stripe');

// Configurações
require('dotenv').config();
const SUPABASE_URL = 'https://oujlbmfqsgwsxddgualz.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;

if (!SUPABASE_SERVICE_KEY || !STRIPE_SECRET_KEY) {
  console.error('❌ Variáveis de ambiente não encontradas');
  console.log('SUPABASE_SERVICE_KEY:', SUPABASE_SERVICE_KEY ? 'Definida' : 'Não definida');
  console.log('STRIPE_SECRET_KEY:', STRIPE_SECRET_KEY ? 'Definida' : 'Não definida');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
const stripe = new Stripe(STRIPE_SECRET_KEY);

// ID do usuário que teve problema
const USER_ID = '612985af-b040-4c72-8d78-ccbe038973b1';

async function fixSubscriptionUpdate() {
  try {
    console.log('🔍 Verificando assinatura do usuário:', USER_ID);
    
    // 1. Buscar assinatura atual no banco
    const { data: currentSub, error: subError } = await supabase
      .from('subscriptions')
      .select(`
        *,
        plans(code, name, price)
      `)
      .eq('user_id', USER_ID)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    if (subError) {
      console.error('❌ Erro ao buscar assinatura:', subError);
      return;
    }
    
    console.log('📋 Assinatura atual:', {
      id: currentSub.id,
      plan: currentSub.plans?.code,
      stripe_subscription_id: currentSub.stripe_subscription_id,
      status: currentSub.status
    });
    
    // 2. Verificar assinatura no Stripe
    if (currentSub.stripe_subscription_id) {
      const stripeSubscription = await stripe.subscriptions.retrieve(
        currentSub.stripe_subscription_id
      );
      
      console.log('💳 Assinatura no Stripe:', {
        id: stripeSubscription.id,
        status: stripeSubscription.status,
        current_period_end: new Date(stripeSubscription.current_period_end * 1000),
        price_id: stripeSubscription.items.data[0]?.price.id
      });
      
      // 3. Mapear price_id para plan_code
      const priceId = stripeSubscription.items.data[0]?.price.id;
      let newPlanCode = 'FREE';
      
      // Mapeamento baseado nos price_ids do Stripe
      switch (priceId) {
        case process.env.STRIPE_START_PRICE_ID:
        case 'price_1RfWk0E6J8OSZPHghr0N7YMy': // START mensal
          newPlanCode = 'START';
          break;
        case process.env.STRIPE_PRO_PRICE_ID:
        case 'price_1RfWk0E6J8OSZPHgal89rE2W': // PRO mensal
          newPlanCode = 'PRO';
          break;
        case process.env.STRIPE_SUPER_PLUS_PRICE_ID:
        case 'price_1RfWk1E6J8OSZPHguOjga8um': // SUPER_PLUS mensal
          newPlanCode = 'SUPER_PLUS';
          break;
        default:
          console.log('⚠️ Price ID não reconhecido:', priceId);
      }
      
      console.log('🎯 Plano detectado no Stripe:', newPlanCode);
      
      // 4. Verificar se precisa atualizar
      if (currentSub.plans?.code !== newPlanCode) {
        console.log(`🔄 Atualizando plano de ${currentSub.plans?.code} para ${newPlanCode}`);
        
        // Buscar o novo plano
        const { data: newPlan, error: planError } = await supabase
          .from('plans')
          .select('id')
          .eq('code', newPlanCode)
          .single();
        
        if (planError) {
          console.error('❌ Erro ao buscar novo plano:', planError);
          return;
        }
        
        // Atualizar assinatura
        const { error: updateError } = await supabase
          .from('subscriptions')
          .update({
            plan_id: newPlan.id,
            status: stripeSubscription.status,
            current_period_start: new Date(stripeSubscription.current_period_start * 1000),
            current_period_end: new Date(stripeSubscription.current_period_end * 1000),
            updated_at: new Date().toISOString()
          })
          .eq('id', currentSub.id);
        
        if (updateError) {
          console.error('❌ Erro ao atualizar assinatura:', updateError);
          return;
        }
        
        // Criar/atualizar limites do plano
        const { error: limitsError } = await supabase
          .rpc('create_plan_limits_for_user', {
            user_id: USER_ID,
            plan_id: newPlan.id
          });
        
        if (limitsError) {
          console.error('⚠️ Erro ao criar limites do plano:', limitsError);
        }
        
        console.log('✅ Assinatura atualizada com sucesso!');
        
        // Verificar resultado
        const { data: updatedSub } = await supabase
          .from('subscriptions')
          .select(`
            *,
            plans(code, name, price)
          `)
          .eq('id', currentSub.id)
          .single();
        
        console.log('📋 Assinatura após atualização:', {
          plan: updatedSub.plans?.code,
          status: updatedSub.status,
          current_period_end: updatedSub.current_period_end
        });
        
      } else {
        console.log('✅ Assinatura já está correta, nenhuma atualização necessária.');
      }
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

// Executar correção
fixSubscriptionUpdate();

module.exports = { fixSubscriptionUpdate };