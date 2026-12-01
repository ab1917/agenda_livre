// Script para criar Price IDs anuais no Stripe
const Stripe = require('stripe');
require('dotenv').config();

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const stripe = new Stripe(STRIPE_SECRET_KEY);

// Configuração dos planos com preços anuais
const YEARLY_PLANS = {
  START: {
    name: 'Agenda Livre - Start (Anual)',
    monthlyPrice: 2490, // R$ 24,90
    yearlyPrice: 24900, // R$ 249,00 (equivale a R$ 20,75/mês)
    existingProductId: null // Será preenchido automaticamente
  },
  PRO: {
    name: 'Agenda Livre - Pro (Anual)',
    monthlyPrice: 7990, // R$ 79,90
    yearlyPrice: 79900, // R$ 799,00 (equivale a R$ 66,58/mês)
    existingProductId: null
  },
  SUPER_PLUS: {
    name: 'Agenda Livre - Super Plus (Anual)',
    monthlyPrice: 15990, // R$ 159,90
    yearlyPrice: 159900, // R$ 1599,00 (equivale a R$ 133,25/mês)
    existingProductId: null
  }
};

// Price IDs mensais existentes
const EXISTING_MONTHLY_PRICES = {
  START: 'price_1RfWk0E6J8OSZPHghr0N7YMy',
  PRO: 'price_1RfWk0E6J8OSZPHgal89rE2W',
  SUPER_PLUS: 'price_1RfWk1E6J8OSZPHguOjga8um'
};

async function createYearlyPrices() {
  try {
    console.log('🚀 Criando Price IDs anuais no Stripe...');
    console.log('=' .repeat(60));

    for (const [planName, config] of Object.entries(YEARLY_PLANS)) {
      console.log(`\n📦 Processando plano: ${planName}`);
      
      try {
        // Primeiro, buscar o produto existente através do price mensal
        const monthlyPriceId = EXISTING_MONTHLY_PRICES[planName];
        console.log(`   🔍 Buscando produto através do Price ID mensal: ${monthlyPriceId}`);
        
        const monthlyPrice = await stripe.prices.retrieve(monthlyPriceId);
        const productId = monthlyPrice.product;
        
        console.log(`   ✅ Produto encontrado: ${productId}`);
        
        // Criar o Price ID anual para o mesmo produto
        const yearlyPrice = await stripe.prices.create({
          product: productId,
          unit_amount: config.yearlyPrice,
          currency: 'brl',
          recurring: {
            interval: 'year'
          },
          metadata: {
            plan_name: planName,
            billing_type: 'yearly',
            monthly_equivalent: (config.yearlyPrice / 12 / 100).toFixed(2)
          }
        });
        
        console.log(`   ✅ Price ID anual criado: ${yearlyPrice.id}`);
        console.log(`   💰 Valor anual: R$ ${(config.yearlyPrice / 100).toFixed(2)}`);
        console.log(`   📊 Equivale a: R$ ${(config.yearlyPrice / 12 / 100).toFixed(2)}/mês`);
        
        // Calcular economia
        const monthlyTotal = config.monthlyPrice * 12;
        const savings = ((monthlyTotal - config.yearlyPrice) / monthlyTotal * 100).toFixed(1);
        console.log(`   💡 Economia: ${savings}% comparado ao plano mensal`);
        
      } catch (error) {
        console.error(`   ❌ Erro ao processar ${planName}:`, error.message);
      }
    }
    
    console.log('\n🎉 Processo concluído!');
    console.log('\n📋 Próximos passos:');
    console.log('1. Copie os Price IDs anuais gerados acima');
    console.log('2. Atualize o arquivo src/config/stripe.ts com os novos IDs');
    console.log('3. Teste o checkout com cobrança anual');
    
  } catch (error) {
    console.error('❌ Erro geral:', error.message);
  }
}

// Executar o script
if (require.main === module) {
  createYearlyPrices();
}

module.exports = { createYearlyPrices };