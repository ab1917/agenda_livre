// Script para verificar se os planos do Stripe estão configurados como assinaturas recorrentes
const Stripe = require('stripe');
require('dotenv').config();

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const stripe = new Stripe(STRIPE_SECRET_KEY);

// IDs dos preços dos planos
const PRICE_IDS = {
  START: process.env.STRIPE_START_PRICE_ID,
  PRO: process.env.STRIPE_PRO_PRICE_ID,
  SUPER_PLUS: process.env.STRIPE_SUPER_PLUS_PRICE_ID
};

async function checkRecurringConfiguration() {
  try {
    console.log('🔍 Verificando configuração de assinaturas recorrentes...');
    console.log('=' .repeat(70));
    
    console.log('\n📋 IDs dos preços configurados:');
    Object.entries(PRICE_IDS).forEach(([plan, priceId]) => {
      console.log(`   ${plan}: ${priceId}`);
    });
    
    console.log('\n🔍 Verificando cada preço no Stripe...');
    console.log('-' .repeat(70));
    
    for (const [planName, priceId] of Object.entries(PRICE_IDS)) {
      if (!priceId) {
        console.log(`\n❌ ${planName}: Price ID não configurado`);
        continue;
      }
      
      try {
        console.log(`\n📦 Plano: ${planName}`);
        console.log(`   Price ID: ${priceId}`);
        
        // Buscar informações do preço
        const price = await stripe.prices.retrieve(priceId, {
          expand: ['product']
        });
        
        console.log(`   ✅ Preço encontrado:`);
        console.log(`      Valor: ${price.currency.toUpperCase()} ${(price.unit_amount / 100).toFixed(2)}`);
        console.log(`      Tipo: ${price.type}`);
        console.log(`      Ativo: ${price.active}`);
        
        // Verificar se é recorrente
        if (price.recurring) {
          console.log(`      🔄 RECORRENTE: ${price.recurring.interval}`);
          console.log(`      📅 Intervalo: ${price.recurring.interval_count} ${price.recurring.interval}(s)`);
          console.log(`      🔁 Uso: ${price.recurring.usage_type}`);
          
          if (price.recurring.trial_period_days) {
            console.log(`      🆓 Período de teste: ${price.recurring.trial_period_days} dias`);
          }
        } else {
          console.log(`      ⚠️ NÃO RECORRENTE - Este é um pagamento único!`);
        }
        
        // Verificar informações do produto
        if (price.product && typeof price.product === 'object') {
          console.log(`      📦 Produto: ${price.product.name}`);
          console.log(`      📝 Descrição: ${price.product.description || 'N/A'}`);
          console.log(`      🏷️ Ativo: ${price.product.active}`);
        }
        
      } catch (error) {
        console.log(`   ❌ Erro ao buscar preço ${priceId}:`, error.message);
      }
    }
    
    console.log('\n' + '=' .repeat(70));
    console.log('📊 RESUMO DA VERIFICAÇÃO');
    console.log('=' .repeat(70));
    
    // Verificar novamente e dar recomendações
    let allRecurring = true;
    let hasIssues = false;
    
    for (const [planName, priceId] of Object.entries(PRICE_IDS)) {
      if (!priceId) {
        console.log(`❌ ${planName}: Price ID não configurado`);
        hasIssues = true;
        continue;
      }
      
      try {
        const price = await stripe.prices.retrieve(priceId);
        
        if (!price.recurring) {
          console.log(`⚠️ ${planName}: Configurado como pagamento único (não recorrente)`);
          allRecurring = false;
          hasIssues = true;
        } else {
          console.log(`✅ ${planName}: Configurado como assinatura recorrente (${price.recurring.interval})`);
        }
        
        if (!price.active) {
          console.log(`⚠️ ${planName}: Preço está inativo`);
          hasIssues = true;
        }
        
      } catch (error) {
        console.log(`❌ ${planName}: Erro ao verificar - ${error.message}`);
        hasIssues = true;
      }
    }
    
    console.log('\n' + '-' .repeat(70));
    
    if (allRecurring && !hasIssues) {
      console.log('🎉 TUDO CORRETO!');
      console.log('✅ Todos os planos estão configurados como assinaturas recorrentes');
      console.log('✅ Os usuários serão cobrados automaticamente na mesma data todo mês');
      console.log('✅ O Stripe gerenciará automaticamente:');
      console.log('   - Cobrança recorrente mensal');
      console.log('   - Renovação automática');
      console.log('   - Falhas de pagamento');
      console.log('   - Cancelamentos');
    } else {
      console.log('⚠️ PROBLEMAS ENCONTRADOS!');
      
      if (!allRecurring) {
        console.log('\n🔧 AÇÃO NECESSÁRIA:');
        console.log('Alguns preços não estão configurados como recorrentes.');
        console.log('Para corrigir:');
        console.log('1. Acesse o Dashboard do Stripe');
        console.log('2. Vá em Products > Prices');
        console.log('3. Para cada preço não recorrente:');
        console.log('   - Crie um novo preço recorrente');
        console.log('   - Configure como "Recurring" com intervalo "Monthly"');
        console.log('   - Atualize as variáveis de ambiente com os novos Price IDs');
      }
      
      if (hasIssues) {
        console.log('\n🔧 OUTRAS AÇÕES:');
        console.log('- Verifique se todos os Price IDs estão corretos no .env');
        console.log('- Ative preços inativos se necessário');
        console.log('- Teste o fluxo de pagamento após as correções');
      }
    }
    
    console.log('\n📚 DOCUMENTAÇÃO:');
    console.log('Para mais informações sobre assinaturas recorrentes:');
    console.log('https://stripe.com/docs/billing/subscriptions/overview');
    
    console.log('\n' + '=' .repeat(70));
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

// Executar verificação
checkRecurringConfiguration();

module.exports = { checkRecurringConfiguration };