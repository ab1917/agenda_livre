import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const userId = '612985af-b040-4c72-8d78-ccbe038973b1';

// IDs da assinatura que vamos manter (a mais antiga - janeiro)
const CORRECT_CUSTOMER_ID = 'cus_Tq7IC2ZW1mvFzV';
const CORRECT_SUBSCRIPTION_ID = 'sub_1SsR3fE6J8OSZPHg757F5KZK';
const PLAN_ID = 'b4f04513-47e3-4d78-824a-4cd59019f2f6'; // START

async function fixSafetyBr79() {
  console.log('🔧 CORRIGINDO PROBLEMA DO SAFETYBR79\n');
  console.log('=' .repeat(70));
  
  try {
    // 1. Atualizar tabela professionals com data de expiração
    console.log('\n1️⃣ Atualizando tabela professionals...');
    
    const { data: updatedProfessional, error: profError } = await supabase
      .from('professionals')
      .update({
        plan_expires_at: '2026-03-22T16:48:00.000Z', // Data de expiração da assinatura de janeiro
        updated_at: new Date().toISOString()
      })
      .eq('user_id', userId)
      .select()
      .single();
    
    if (profError) {
      console.error('❌ Erro ao atualizar profissional:', profError);
      throw profError;
    }
    
    console.log('✅ Profissional atualizado com sucesso:');
    console.log(`   - plan: ${updatedProfessional.plan}`);
    console.log(`   - plan_expires_at: ${updatedProfessional.plan_expires_at}`);
    
    // 2. Atualizar tabela subscriptions com período correto
    console.log('\n2️⃣ Atualizando tabela subscriptions...');
    
    const { data: updatedSubscription, error: subError } = await supabase
      .from('subscriptions')
      .update({
        stripe_customer_id: CORRECT_CUSTOMER_ID,
        stripe_subscription_id: CORRECT_SUBSCRIPTION_ID,
        current_period_start: '2026-02-22T16:48:00.000Z', // Início do período atual (22/02)
        current_period_end: '2026-03-22T16:48:00.000Z',   // Fim do período atual (22/03)
        status: 'active',
        updated_at: new Date().toISOString()
      })
      .eq('user_id', userId)
      .select()
      .single();
    
    if (subError) {
      console.error('❌ Erro ao atualizar subscription:', subError);
      throw subError;
    }
    
    console.log('✅ Subscription atualizada com sucesso:');
    console.log(`   - ID: ${updatedSubscription.id}`);
    console.log(`   - Período: ${updatedSubscription.current_period_start} → ${updatedSubscription.current_period_end}`);
    console.log(`   - Status: ${updatedSubscription.status}`);
    
    // 3. Atualizar plan_limits com período correto
    console.log('\n3️⃣ Atualizando plan_limits...');
    
    const { data: updatedPlanLimits, error: limitsError } = await supabase
      .from('plan_limits')
      .update({
        current_period_start: '2026-02-22T16:48:00.000Z',
        current_period_end: '2026-03-22T16:48:00.000Z',
        updated_at: new Date().toISOString()
      })
      .eq('user_id', userId)
      .select()
      .single();
    
    if (limitsError) {
      console.error('❌ Erro ao atualizar plan_limits:', limitsError);
      throw limitsError;
    }
    
    console.log('✅ Plan limits atualizado com sucesso:');
    console.log(`   - ID: ${updatedPlanLimits.id}`);
    console.log(`   - Período: ${updatedPlanLimits.current_period_start} → ${updatedPlanLimits.current_period_end}`);
    
    // 4. Verificar resultado final
    console.log('\n4️⃣ Verificando resultado final...');
    
    const { data: professional } = await supabase
      .from('professionals')
      .select('*')
      .eq('user_id', userId)
      .single();
    
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', userId)
      .single();
    
    const { data: planLimits } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', userId)
      .single();
    
    console.log('\n✅ VERIFICAÇÃO FINAL:');
    console.log('\nProfessional:');
    console.log(`   - Plano: ${professional.plan}`);
    console.log(`   - Expira em: ${professional.plan_expires_at}`);
    
    console.log('\nSubscription:');
    console.log(`   - Status: ${subscription.status}`);
    console.log(`   - Customer ID: ${subscription.stripe_customer_id}`);
    console.log(`   - Subscription ID: ${subscription.stripe_subscription_id}`);
    console.log(`   - Período: ${subscription.current_period_start} → ${subscription.current_period_end}`);
    
    console.log('\nPlan Limits:');
    console.log(`   - Período: ${planLimits.current_period_start} → ${planLimits.current_period_end}`);
    console.log(`   - Agendamentos: ${planLimits.appointments_used}/${planLimits.appointments_limit}`);
    console.log(`   - WhatsApp: ${planLimits.whatsapp_messages_used}/${planLimits.whatsapp_messages_limit}`);
    
    // 5. Calcular dias restantes
    const now = new Date();
    const periodEnd = new Date(planLimits.current_period_end);
    const daysRemaining = Math.ceil((periodEnd - now) / (1000 * 60 * 60 * 24));
    
    console.log(`\n📅 Dias restantes no ciclo: ${daysRemaining} dias`);
    
    console.log('\n' + '='.repeat(70));
    console.log('✅ CORREÇÃO CONCLUÍDA COM SUCESSO!');
    console.log('='.repeat(70));
    
    console.log('\n📋 PRÓXIMOS PASSOS:');
    console.log('\n1. CANCELAR ASSINATURAS DUPLICADAS NO STRIPE:');
    console.log('   Acesse: https://dashboard.stripe.com/subscriptions');
    console.log('   Busque por: comercial@safetybr79.com.br');
    console.log('   Cancele:');
    console.log('   - sub_1T40QWE6J8OSZPHgJD2IQsh3 (23/02 14:48)');
    console.log('   - sub_1T44LnE6J8OSZPHg3kg2zb0U (23/02 18:59)');
    console.log('   Mantenha:');
    console.log('   - sub_1SsR3fE6J8OSZPHg757F5KZK (22/01 16:48) ✅');
    
    console.log('\n2. SOLICITAR REEMBOLSO:');
    console.log('   Valor: R$ 49,80 (2 cobranças indevidas de R$ 24,90)');
    
    console.log('\n3. COMUNICAR O CLIENTE:');
    console.log('   Email: comercial@safetybr79.com.br');
    console.log('   Informar sobre correção e reembolso');
    
    console.log('\n4. TESTAR WEBHOOK:');
    console.log('   Aguardar próximo pagamento (22/03/2026) para validar');
    console.log('   Ou simular evento no Stripe para testar');
    
  } catch (error) {
    console.error('\n❌ ERRO DURANTE CORREÇÃO:', error);
    throw error;
  }
}

fixSafetyBr79().catch(console.error);
