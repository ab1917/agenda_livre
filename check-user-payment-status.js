import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkUserPaymentStatus() {
  try {
    const email = 'comercial@safetybr79.com.br';
    
    console.log('🔍 Investigando pagamento e assinatura...\n');
    console.log('═'.repeat(80));
    console.log(`📧 Email: ${email}\n`);

    // 1. Buscar usuário
    const { data: authUser, error: authError } = await supabase.auth.admin.listUsers();
    
    if (authError) {
      console.error('❌ Erro ao buscar usuários:', authError);
      return;
    }

    const user = authUser.users.find(u => u.email === email);
    
    if (!user) {
      console.error('❌ Usuário não encontrado');
      return;
    }

    console.log(`✅ Usuário encontrado: ${user.id}\n`);

    // 2. Buscar profissional
    const { data: professional, error: profError } = await supabase
      .from('professionals')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (profError) {
      console.error('❌ Erro ao buscar profissional:', profError);
      return;
    }

    console.log(`👤 Profissional: ${professional.name}`);
    console.log(`   ID: ${professional.id}`);
    console.log(`   Plano: ${professional.plan}\n`);

    // 3. Buscar assinatura
    const { data: subscriptions, error: subError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    console.log(`📋 Assinaturas encontradas: ${subscriptions?.length || 0}\n`);
    
    if (subscriptions && subscriptions.length > 0) {
      subscriptions.forEach((sub, index) => {
        console.log(`${index + 1}. Assinatura ID: ${sub.id}`);
        console.log(`   Status: ${sub.status}`);
        console.log(`   Plano: ${sub.plan_id}`);
        console.log(`   Stripe ID: ${sub.stripe_subscription_id || 'N/A'}`);
        console.log(`   Período: ${sub.current_period_start} até ${sub.current_period_end}`);
        console.log(`   Cancelar no fim: ${sub.cancel_at_period_end}`);
        console.log(`   Criado: ${sub.created_at}`);
        console.log(`   Atualizado: ${sub.updated_at}\n`);
      });
    }

    // 4. Buscar pagamentos Stripe
    const { data: stripePayments, error: payError } = await supabase
      .from('stripe_payments')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    console.log(`💳 Pagamentos Stripe encontrados: ${stripePayments?.length || 0}\n`);
    
    if (stripePayments && stripePayments.length > 0) {
      stripePayments.forEach((payment, index) => {
        console.log(`${index + 1}. Pagamento ID: ${payment.id}`);
        console.log(`   Status: ${payment.status}`);
        console.log(`   Valor: R$ ${(payment.amount_cents / 100).toFixed(2)}`);
        console.log(`   Data: ${payment.payment_date}`);
        console.log(`   Stripe Payment Intent: ${payment.stripe_payment_intent_id || 'N/A'}`);
        console.log(`   Próxima cobrança: ${payment.next_billing_date || 'N/A'}`);
        console.log(`   Período: ${payment.current_period_start} até ${payment.current_period_end}`);
        console.log(`   Criado: ${payment.created_at}\n`);
      });
    }

    // 5. Buscar plan_limits
    const { data: planLimits, error: limitsError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    console.log(`📊 Plan Limits encontrados: ${planLimits?.length || 0}\n`);
    
    if (planLimits && planLimits.length > 0) {
      planLimits.forEach((limit, index) => {
        console.log(`${index + 1}. Plan Limit ID: ${limit.id}`);
        console.log(`   Agendamentos: ${limit.appointments_used}/${limit.appointments_limit}`);
        console.log(`   WhatsApp: ${limit.whatsapp_messages_used}/${limit.whatsapp_messages_limit}`);
        console.log(`   Período: ${limit.current_period_start} até ${limit.current_period_end}`);
        console.log(`   Criado: ${limit.created_at}`);
        console.log(`   Atualizado: ${limit.updated_at}\n`);
      });
    }

    // 6. Buscar payment_overdue_status
    const { data: overdueStatus, error: overdueError } = await supabase
      .from('payment_overdue_status')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false})
      .limit(1)
      .maybeSingle();

    if (overdueStatus) {
      console.log(`⚠️  Status de Atraso:`);
      console.log(`   Está atrasado: ${overdueStatus.is_overdue}`);
      console.log(`   Dias de atraso: ${overdueStatus.days_overdue}`);
      console.log(`   Está bloqueado: ${overdueStatus.is_blocked}`);
      console.log(`   Próxima cobrança: ${overdueStatus.next_billing_date}`);
      console.log(`   Atualizado: ${overdueStatus.updated_at}\n`);
    } else {
      console.log(`✅ Sem status de atraso registrado\n`);
    }

    console.log('═'.repeat(80));
    console.log('\n📝 ANÁLISE:\n');

    // Análise
    const latestSub = subscriptions?.[0];
    const latestPayment = stripePayments?.[0];
    const latestLimit = planLimits?.[0];

    if (latestPayment && latestPayment.status === 'succeeded') {
      console.log('✅ Último pagamento foi bem-sucedido');
      console.log(`   Data: ${latestPayment.payment_date}`);
      console.log(`   Valor: R$ ${(latestPayment.amount_cents / 100).toFixed(2)}`);
    } else if (latestPayment) {
      console.log(`⚠️  Último pagamento com status: ${latestPayment.status}`);
    } else {
      console.log('❌ Nenhum pagamento encontrado');
    }

    if (latestSub) {
      console.log(`\n📋 Status da assinatura: ${latestSub.status}`);
      if (latestSub.status !== 'active') {
        console.log('   ⚠️  Assinatura não está ativa!');
      }
    }

    if (overdueStatus && overdueStatus.is_blocked) {
      console.log('\n🚫 USUÁRIO ESTÁ BLOQUEADO POR ATRASO DE PAGAMENTO');
      console.log(`   Dias de atraso: ${overdueStatus.days_overdue}`);
    }

    console.log('\n═'.repeat(80));

  } catch (error) {
    console.error('❌ Erro:', error);
  }
}

checkUserPaymentStatus();
