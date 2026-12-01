// Script para verificar a consistência do ciclo de cobrança
const { createClient } = require('@supabase/supabase-js');
const Stripe = require('stripe');
require('dotenv').config();

// Configurações
const SUPABASE_URL = 'https://oujlbmfqsgwsxddgualz.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
const stripe = new Stripe(STRIPE_SECRET_KEY);

async function verifyBillingCycleConsistency() {
  try {
    console.log('📅 Verificando consistência do ciclo de cobrança...');
    console.log('=' .repeat(70));
    
    // 1. Buscar assinaturas ativas no banco
    console.log('\n1. 📊 Buscando assinaturas ativas no banco...');
    
    const { data: subscriptions, error: subError } = await supabase
      .from('subscriptions')
      .select(`
        *,
        plans!inner(name, code, price)
      `)
      .eq('status', 'active')
      .not('stripe_subscription_id', 'is', null)
      .limit(10); // Limitar para não sobrecarregar
    
    if (subError) {
      console.error('❌ Erro ao buscar assinaturas:', subError.message);
      return;
    }
    
    console.log(`✅ Encontradas ${subscriptions?.length || 0} assinaturas ativas`);
    
    if (!subscriptions || subscriptions.length === 0) {
      console.log('ℹ️ Nenhuma assinatura ativa encontrada para verificar');
      return;
    }
    
    // 2. Verificar cada assinatura
    console.log('\n2. 🔍 Verificando consistência de cada assinatura...');
    console.log('-' .repeat(70));
    
    let consistentCount = 0;
    let inconsistentCount = 0;
    
    for (const subscription of subscriptions) {
      console.log(`\n📋 Assinatura: ${subscription.id}`);
      console.log(`   Usuário: ${subscription.user_id}`);
      console.log(`   Plano: ${subscription.plans.name} (${subscription.plans.code})`);
      console.log(`   Stripe ID: ${subscription.stripe_subscription_id}`);
      
      try {
        // Buscar dados no Stripe
        const stripeSubscription = await stripe.subscriptions.retrieve(
          subscription.stripe_subscription_id
        );
        
        console.log(`   Status Stripe: ${stripeSubscription.status}`);
        
        // Verificar datas
        const dbStart = new Date(subscription.current_period_start);
        const dbEnd = new Date(subscription.current_period_end);
        
        let stripeStart, stripeEnd;
        
        if (stripeSubscription.current_period_start && stripeSubscription.current_period_end) {
          stripeStart = new Date(stripeSubscription.current_period_start * 1000);
          stripeEnd = new Date(stripeSubscription.current_period_end * 1000);
        } else {
          // Usar dados da última fatura se não houver período atual
          const invoices = await stripe.invoices.list({
            subscription: subscription.stripe_subscription_id,
            limit: 1
          });
          
          if (invoices.data.length > 0) {
            const invoice = invoices.data[0];
            stripeStart = new Date(invoice.period_start * 1000);
            stripeEnd = new Date(invoice.period_end * 1000);
          }
        }
        
        console.log(`   📅 Banco - Início: ${dbStart.toISOString()}`);
        console.log(`   📅 Banco - Fim: ${dbEnd.toISOString()}`);
        
        if (stripeStart && stripeEnd) {
          console.log(`   📅 Stripe - Início: ${stripeStart.toISOString()}`);
          console.log(`   📅 Stripe - Fim: ${stripeEnd.toISOString()}`);
          
          // Verificar se as datas estão sincronizadas (tolerância de 1 hora)
          const startDiff = Math.abs(dbStart.getTime() - stripeStart.getTime());
          const endDiff = Math.abs(dbEnd.getTime() - stripeEnd.getTime());
          const tolerance = 60 * 60 * 1000; // 1 hora em ms
          
          if (startDiff <= tolerance && endDiff <= tolerance) {
            console.log(`   ✅ SINCRONIZADO - Datas consistentes`);
            consistentCount++;
            
            // Verificar se a data de cobrança é consistente
            const billingDay = stripeStart.getDate();
            const nextBillingDay = stripeEnd.getDate();
            
            console.log(`   📅 Dia de cobrança: ${billingDay}`);
            console.log(`   📅 Próxima cobrança: ${nextBillingDay}`);
            
            if (billingDay === nextBillingDay) {
              console.log(`   ✅ Cobrança sempre no mesmo dia do mês`);
            } else {
              console.log(`   ⚠️ Dias de cobrança diferentes (pode ser normal em meses com diferentes números de dias)`);
            }
            
          } else {
            console.log(`   ❌ DESSINCRONIZADO - Diferença significativa nas datas`);
            console.log(`      Diferença início: ${Math.round(startDiff / 1000 / 60)} minutos`);
            console.log(`      Diferença fim: ${Math.round(endDiff / 1000 / 60)} minutos`);
            inconsistentCount++;
          }
        } else {
          console.log(`   ⚠️ Não foi possível obter datas do Stripe`);
          inconsistentCount++;
        }
        
        // Verificar próxima cobrança
        if (stripeSubscription.status === 'active') {
          const nextInvoice = await stripe.invoices.retrieveUpcoming({
            subscription: subscription.stripe_subscription_id
          });
          
          const nextBilling = new Date(nextInvoice.period_start * 1000);
          console.log(`   📅 Próxima cobrança: ${nextBilling.toISOString()}`);
          
          // Verificar se a próxima cobrança mantém o mesmo dia
          const currentDay = stripeStart ? stripeStart.getDate() : dbStart.getDate();
          const nextDay = nextBilling.getDate();
          
          if (currentDay === nextDay) {
            console.log(`   ✅ Próxima cobrança mantém o mesmo dia (${nextDay})`);
          } else {
            console.log(`   ℹ️ Próxima cobrança em dia diferente: ${currentDay} → ${nextDay}`);
            console.log(`      (Normal para meses com diferentes números de dias)`);
          }
        }
        
      } catch (stripeError) {
        console.log(`   ❌ Erro ao verificar no Stripe: ${stripeError.message}`);
        inconsistentCount++;
      }
    }
    
    // 3. Resumo final
    console.log('\n' + '=' .repeat(70));
    console.log('📊 RESUMO DA VERIFICAÇÃO');
    console.log('=' .repeat(70));
    
    console.log(`✅ Assinaturas sincronizadas: ${consistentCount}`);
    console.log(`❌ Assinaturas com problemas: ${inconsistentCount}`);
    
    const totalChecked = consistentCount + inconsistentCount;
    if (totalChecked > 0) {
      const successRate = (consistentCount / totalChecked * 100).toFixed(1);
      console.log(`📈 Taxa de sucesso: ${successRate}%`);
    }
    
    console.log('\n🔄 COMO FUNCIONAM AS ASSINATURAS RECORRENTES:');
    console.log('✅ Cobrança automática todo mês na mesma data');
    console.log('✅ Se o dia não existir no mês (ex: 31 em fevereiro), cobra no último dia');
    console.log('✅ Renovação automática até cancelamento');
    console.log('✅ Webhooks notificam sobre pagamentos e falhas');
    
    console.log('\n📅 EXEMPLOS DE CICLO DE COBRANÇA:');
    console.log('• Assinatura criada em 15/01 → próximas cobranças: 15/02, 15/03, 15/04...');
    console.log('• Assinatura criada em 31/01 → próximas cobranças: 28/02, 31/03, 30/04...');
    console.log('• Assinatura criada em 29/01 → próximas cobranças: 28/02, 29/03, 29/04...');
    
    if (inconsistentCount > 0) {
      console.log('\n🔧 AÇÕES RECOMENDADAS:');
      console.log('1. Verificar assinaturas dessincronizadas');
      console.log('2. Executar script de sincronização se necessário');
      console.log('3. Monitorar webhooks para manter sincronização');
    } else {
      console.log('\n🎉 TUDO FUNCIONANDO PERFEITAMENTE!');
      console.log('As assinaturas estão configuradas corretamente para cobrança recorrente.');
    }
    
    console.log('\n' + '=' .repeat(70));
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

// Executar verificação
verifyBillingCycleConsistency();

module.exports = { verifyBillingCycleConsistency };