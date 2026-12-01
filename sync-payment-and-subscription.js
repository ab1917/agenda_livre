import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function syncPaymentAndSubscription() {
  try {
    const email = 'comercial@safetybr79.com.br';
    
    console.log('🔄 Sincronizando pagamento e assinatura...\n');
    console.log('═'.repeat(80));

    // 1. Buscar usuário
    const { data: authUser } = await supabase.auth.admin.listUsers();
    const user = authUser.users.find(u => u.email === email);
    
    if (!user) {
      console.error('❌ Usuário não encontrado');
      return;
    }

    console.log(`✅ Usuário: ${user.id}\n`);

    // 2. Buscar assinatura
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (!subscription) {
      console.error('❌ Assinatura não encontrada');
      return;
    }

    console.log(`📋 Assinatura encontrada:`);
    console.log(`   Status: ${subscription.status}`);
    console.log(`   Período: ${subscription.current_period_start} até ${subscription.current_period_end}\n`);

    // 3. Buscar plan_limits
    const { data: planLimits } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (!planLimits) {
      console.error('❌ Plan limits não encontrado');
      return;
    }

    console.log(`📊 Plan Limits atual:`);
    console.log(`   Período: ${planLimits.current_period_start} até ${planLimits.current_period_end}`);
    console.log(`   Atualizado: ${planLimits.updated_at}\n`);

    // 4. Verificar se precisa criar novo registro de pagamento
    const now = new Date();
    const periodStart = new Date(planLimits.current_period_start);
    const periodEnd = new Date(planLimits.current_period_end);

    console.log(`🔍 Verificando se período está ativo...`);
    console.log(`   Agora: ${now.toISOString()}`);
    console.log(`   Início: ${periodStart.toISOString()}`);
    console.log(`   Fim: ${periodEnd.toISOString()}`);
    console.log(`   Está ativo: ${now >= periodStart && now <= periodEnd}\n`);

    // 5. Criar registro de pagamento para o período atual
    const paymentDate = planLimits.current_period_start;
    const nextBillingDate = planLimits.current_period_end;

    console.log(`💳 Criando registro de pagamento...`);

    const { data: newPayment, error: paymentError } = await supabase
      .from('stripe_payments')
      .insert({
        user_id: user.id,
        stripe_payment_intent_id: `manual_sync_${Date.now()}`,
        amount_cents: 2490, // R$ 24,90
        currency: 'brl',
        status: 'succeeded',
        payment_date: paymentDate,
        payment_method: 'card',
        next_billing_date: nextBillingDate,
        current_period_start: planLimits.current_period_start,
        current_period_end: planLimits.current_period_end,
        metadata: {
          sync_type: 'manual',
          sync_date: new Date().toISOString(),
          reason: 'Payment processed but not recorded'
        }
      })
      .select()
      .single();

    if (paymentError) {
      console.error('❌ Erro ao criar pagamento:', paymentError);
      return;
    }

    console.log(`✅ Pagamento criado com sucesso!`);
    console.log(`   ID: ${newPayment.id}`);
    console.log(`   Data: ${newPayment.payment_date}`);
    console.log(`   Valor: R$ ${(newPayment.amount_cents / 100).toFixed(2)}\n`);

    // 6. Atualizar assinatura se necessário
    if (subscription.status !== 'active') {
      console.log(`🔄 Atualizando status da assinatura para 'active'...`);
      
      const { error: subError } = await supabase
        .from('subscriptions')
        .update({
          status: 'active',
          current_period_start: planLimits.current_period_start,
          current_period_end: planLimits.current_period_end,
          updated_at: new Date().toISOString()
        })
        .eq('id', subscription.id);

      if (subError) {
        console.error('❌ Erro ao atualizar assinatura:', subError);
      } else {
        console.log(`✅ Assinatura atualizada!\n`);
      }
    }

    // 7. Remover status de atraso se existir
    const { data: overdueStatus } = await supabase
      .from('payment_overdue_status')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (overdueStatus && (overdueStatus.is_overdue || overdueStatus.is_blocked)) {
      console.log(`🔓 Removendo bloqueio de atraso...`);
      
      const { error: overdueError } = await supabase
        .from('payment_overdue_status')
        .update({
          is_overdue: false,
          is_blocked: false,
          days_overdue: 0,
          next_billing_date: nextBillingDate,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id);

      if (overdueError) {
        console.error('❌ Erro ao atualizar status de atraso:', overdueError);
      } else {
        console.log(`✅ Bloqueio removido!\n`);
      }
    }

    console.log('═'.repeat(80));
    console.log('\n✨ SINCRONIZAÇÃO CONCLUÍDA!\n');
    console.log('📝 Resumo:');
    console.log(`   ✅ Pagamento registrado`);
    console.log(`   ✅ Assinatura ativa`);
    console.log(`   ✅ Período atualizado`);
    console.log(`   ✅ Bloqueio removido (se existia)`);
    console.log('\n💡 O usuário agora deve ter acesso completo ao sistema.\n');
    console.log('═'.repeat(80));

  } catch (error) {
    console.error('❌ Erro:', error);
  }
}

syncPaymentAndSubscription();
