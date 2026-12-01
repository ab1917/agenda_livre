
const Stripe = require('stripe');
const { createClient } = require('@supabase/supabase-js');

// Configurações
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;

if (!STRIPE_SECRET_KEY) {
  console.error('❌ Erro: STRIPE_SECRET_KEY é obrigatório.');
  process.exit(1);
}

const stripe = new Stripe(STRIPE_SECRET_KEY);
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const TARGET_EMAIL = 'comercial@safetybr79.com.br';

async function checkStripeAndSync() {
  console.log(`🔍 Verificando Stripe para: ${TARGET_EMAIL}`);

  try {
    // 1. Buscar Customer no Stripe pelo email
    const customers = await stripe.customers.list({
      email: TARGET_EMAIL,
      limit: 1
    });

    if (customers.data.length === 0) {
      console.log('❌ Cliente não encontrado no Stripe com este email.');
      return;
    }

    const customer = customers.data[0];
    console.log(`✅ Cliente encontrado no Stripe: ${customer.id}`);

    // 2. Buscar Subscriptions do Customer
    const subscriptions = await stripe.subscriptions.list({
      customer: customer.id,
      status: 'all',
      limit: 5
    });

    console.log(`\n📦 Assinaturas no Stripe (${subscriptions.data.length}):`);
    
    let activeSub = null;
    
    subscriptions.data.forEach(sub => {
      console.log(`   ID: ${sub.id}`);
      console.log(`   Status: ${sub.status}`);
      if (sub.status === 'active' || sub.status === 'trialing') {
        activeSub = sub;
      }
    });

    // 3. Buscar Pagamentos
    const charges = await stripe.charges.list({
      customer: customer.id,
      limit: 5
    });

    // 4. Sincronizar
    if (activeSub) {
      console.log('\n🔄 Sincronizando dados com o Supabase...');
      
      const { data: { users }, error: authError } = await supabase.auth.admin.listUsers();
      const user = users.find(u => u.email === TARGET_EMAIL);
      
      if (!user) {
        console.error('❌ Usuário não encontrado no Supabase Auth.');
        return;
      }

      const planName = getPlanNameFromPrice(activeSub.items.data[0].price.id);
      const planId = getPlanIdFromCode(planName);
      
      console.log(`   Plano: ${planName} (ID: ${planId})`);
      
      // Tratamento seguro de datas
      const currentPeriodEnd = activeSub.current_period_end 
        ? new Date(activeSub.current_period_end * 1000).toISOString() 
        : new Date(Date.now() + 30*24*60*60*1000).toISOString(); // +30 dias fallback

      // Tentar atualizar Professionals (pode falhar se colunas não existirem)
      try {
        const { error: profError } = await supabase
          .from('professionals')
          .update({
            // stripe_customer_id: customer.id, // Comentado pois deu erro antes
            plan: planName.toLowerCase(),
          })
          .eq('user_id', user.id);

        if (profError) {
             console.log('⚠️ Erro ao atualizar professionals (possível coluna inexistente):', profError.message);
        } else {
             console.log('✅ Professionals atualizado.');
        }
      } catch (e) {
          console.log('⚠️ Exceção ao atualizar professionals:', e.message);
      }

      // Atualizar Subscriptions
      const subData = {
        user_id: user.id,
        stripe_subscription_id: activeSub.id,
        stripe_customer_id: customer.id,
        status: activeSub.status,
        current_period_end: currentPeriodEnd,
        cancel_at_period_end: activeSub.cancel_at_period_end,
        plan_id: planId,
      };

      // Verificar se já existe por stripe_subscription_id
      const { data: existingSub, error: findError } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('stripe_subscription_id', activeSub.id)
        .maybeSingle();

      if (existingSub) {
        const { error: upError } = await supabase
          .from('subscriptions')
          .update(subData)
          .eq('id', existingSub.id);
        if (upError) console.error('❌ Erro ao atualizar subscription:', upError);
        else console.log('✅ Subscription atualizada.');
      } else {
        // Se não achou pelo ID do stripe, ver se tem alguma ativa do usuário e atualizar ou inserir nova
         const { data: userSub } = await supabase
            .from('subscriptions')
            .select('*')
            .eq('user_id', user.id)
            .maybeSingle();
            
         if (userSub) {
             const { error: upError2 } = await supabase
              .from('subscriptions')
              .update(subData)
              .eq('id', userSub.id);
            if (upError2) console.error('❌ Erro ao atualizar subscription existente do usuário:', upError2);
            else console.log('✅ Subscription do usuário atualizada.');
         } else {
            const { error: insError } = await supabase
              .from('subscriptions')
              .insert([subData]);
            if (insError) console.error('❌ Erro ao inserir subscription:', insError);
            else console.log('✅ Subscription inserida.');
         }
      }
      
      // Pagamentos
      const lastCharge = charges.data.find(c => c.status === 'succeeded');
      if (lastCharge) {
          const { data: existingPay } = await supabase
            .from('stripe_payments')
            .select('*')
            .eq('stripe_payment_id', lastCharge.id)
            .maybeSingle();
            
          if (!existingPay) {
              const payData = {
                  user_id: user.id,
                  stripe_payment_id: lastCharge.id,
                  amount_cents: lastCharge.amount,
                  currency: lastCharge.currency,
                  status: lastCharge.status,
                  payment_date: new Date(lastCharge.created * 1000).toISOString(),
                  metadata: lastCharge.metadata || {}
              };
               const { error: payInsError } = await supabase
                .from('stripe_payments')
                .insert([payData]);
                
               if (payInsError) console.error('❌ Erro ao inserir pagamento:', payInsError);
               else console.log('✅ Pagamento inserido no histórico.');
          }
      }

    } else {
        console.log('⚠️ Nenhuma assinatura ativa encontrada no Stripe.');
    }

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

function getPlanNameFromPrice(priceId) {
  const prices = {
    'price_1RfWk0E6J8OSZPHghr0N7YMy': 'START',
    'price_1RneV7E6J8OSZPHgni2EsjoS': 'START',
    'price_1RfWk0E6J8OSZPHgal89rE2W': 'PRO',
    'price_1RneV8E6J8OSZPHgaUohq7YS': 'PRO',
    'price_1RfWk1E6J8OSZPHguOjga8um': 'SUPER_PLUS',
    'price_1RneV9E6J8OSZPHgUyOpfFYA': 'SUPER_PLUS',
  };
  return prices[priceId] || 'FREE';
}

function getPlanIdFromCode(code) {
    const ids = {
        'START': 'b4f04513-47e3-4d78-824a-4cd59019f2f6',
        'PRO': '4db720f7-11e5-4187-9553-18c27dec3c9a',
        'SUPER_PLUS': 'f74ba187-809e-468b-8c7a-57221ef17af9',
        'FREE': 'b0473c65-ab8f-4acb-bb21-0573b1eaab3b'
    };
    return ids[code] || ids['FREE'];
}

checkStripeAndSync();
