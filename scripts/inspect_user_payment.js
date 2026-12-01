
import { createClient } from '@supabase/supabase-js';

// Configurações do Supabase
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('❌ Erro: VITE_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórios.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function checkUserStatus(email) {
  console.log(`🔍 Verificando status para: ${email}`);

  // 1. Buscar Professional ID e User ID pelo email
  // Como o email está na tabela auth.users, e professionals liga user_id, 
  // vamos tentar buscar primeiro na tabela professionals se houver email lá, ou listar users.
  // Como não tenho acesso direto a auth.users.listUsers() sem ser admin auth api (que service role permite),
  // vou tentar buscar na tabela professionals que costuma ter dados do usuário ou fazer um match.
  
  // Vamos tentar listar usuários do auth para achar o ID
  const { data: { users }, error: authError } = await supabase.auth.admin.listUsers();
  
  if (authError) {
    console.error('❌ Erro ao listar usuários:', authError);
    return;
  }

  const user = users.find(u => u.email === email);

  if (!user) {
    console.error('❌ Usuário não encontrado no Auth.');
    return;
  }

  console.log(`✅ Usuário encontrado: ${user.id}`);
  console.log(`   Email: ${user.email}`);
  console.log(`   Last Sign In: ${user.last_sign_in_at}`);

  // 2. Buscar dados na tabela professionals
  const { data: professional, error: profError } = await supabase
    .from('professionals')
    .select('*')
    .eq('user_id', user.id)
    .single();

  if (profError) {
    console.error('❌ Erro ao buscar profissional:', profError);
  } else {
    console.log('\n🏢 Tabela PROFESSIONALS:');
    console.log(`   ID: ${professional.id}`);
    console.log(`   Plan: ${professional.plan}`);
    console.log(`   Status: ${professional.status}`);
    console.log(`   Stripe Customer ID: ${professional.stripe_customer_id}`);
    // console.log(`   Plan Expiration: ${professional.plan_expiration_date}`); // Verificar nome exato da coluna se houver
  }

  // 3. Buscar dados na tabela subscriptions
  const { data: subscriptions, error: subError } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', user.id);

  if (subError) {
    console.error('❌ Erro ao buscar subscriptions:', subError);
  } else {
    console.log('\n📝 Tabela SUBSCRIPTIONS:');
    if (subscriptions.length === 0) {
      console.log('   Nenhuma assinatura encontrada.');
    } else {
      subscriptions.forEach(sub => {
        console.log(`   ID: ${sub.id}`);
        console.log(`   Plan ID: ${sub.plan_id}`);
        console.log(`   Status: ${sub.status}`);
        console.log(`   Current Period End: ${sub.current_period_end}`);
        console.log(`   Cancel At Period End: ${sub.cancel_at_period_end}`);
        console.log('   ---');
      });
    }
  }

  // 4. Buscar pagamentos recentes (stripe_payments ou payments)
  const { data: payments, error: payError } = await supabase
    .from('stripe_payments')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(5);

  if (payError) {
    // Tentar tabela 'payments' se 'stripe_payments' falhar
    console.log('⚠️ Tabela stripe_payments pode não existir ou erro. Tentando tabela payments...');
    const { data: payments2, error: payError2 } = await supabase
        .from('payments')
        .select('*')
        .eq('user_id', user.id) // ou professional_id
        .order('created_at', { ascending: false })
        .limit(5);
        
     if (payments2) {
         console.log('\n💰 Tabela PAYMENTS (fallback):');
         payments2.forEach(p => console.log(p));
     }
  } else {
    console.log('\n💰 Tabela STRIPE_PAYMENTS:');
    if (payments.length === 0) {
      console.log('   Nenhum pagamento Stripe encontrado.');
    } else {
      payments.forEach(p => {
        console.log(`   ID: ${p.id}`);
        console.log(`   Amount: ${p.amount_cents || p.amount}`);
        console.log(`   Status: ${p.status}`);
        console.log(`   Date: ${p.payment_date || p.created_at}`);
        console.log('   ---');
      });
    }
  }
  
  // 5. Verificar logs de notificação ou bloqueio se possível
  // ...
}

checkUserStatus('comercial@safetybr79.com.br');
