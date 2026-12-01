const Stripe = require('stripe');
require('dotenv').config();

// Inicializar Stripe com a chave secreta
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

async function createStripeProducts() {
  try {
    console.log('🚀 Criando produtos no Stripe...');

    // Plano Start
    const startProduct = await stripe.products.create({
      name: 'Agenda Livre - Start',
      description: 'Plano Start com até 100 agendamentos por mês e funcionalidades básicas de automação',
      metadata: {
        plan_id: 'START',
        features: 'Até 100 agendamentos/mês, 10 serviços, WhatsApp automação, relatórios básicos'
      }
    });

    const startPrice = await stripe.prices.create({
      product: startProduct.id,
      unit_amount: 2990, // R$ 29,90 em centavos
      currency: 'brl',
      recurring: {
        interval: 'month'
      },
      metadata: {
        plan_name: 'Start'
      }
    });

    console.log('✅ Plano Start criado:');
    console.log(`   Product ID: ${startProduct.id}`);
    console.log(`   Price ID: ${startPrice.id}`);

    // Plano Pro
    const proProduct = await stripe.products.create({
      name: 'Agenda Livre - Pro',
      description: 'Plano Pro com até 400 agendamentos por mês e automação completa',
      metadata: {
        plan_id: 'PRO',
        features: 'Até 400 agendamentos/mês, 100 serviços, WhatsApp + FAQ, relatórios avançados'
      }
    });

    const proPrice = await stripe.prices.create({
      product: proProduct.id,
      unit_amount: 5990, // R$ 59,90 em centavos
      currency: 'brl',
      recurring: {
        interval: 'month'
      },
      metadata: {
        plan_name: 'Pro'
      }
    });

    console.log('✅ Plano Pro criado:');
    console.log(`   Product ID: ${proProduct.id}`);
    console.log(`   Price ID: ${proPrice.id}`);

    // Plano Super Plus
    const superPlusProduct = await stripe.products.create({
      name: 'Agenda Livre - Super Plus',
      description: 'Plano Super Plus com agendamentos ilimitados e suporte premium',
      metadata: {
        plan_id: 'SUPER_PLUS',
        features: 'Agendamentos ilimitados, serviços ilimitados, suporte 24/7, onboarding personalizado'
      }
    });

    const superPlusPrice = await stripe.prices.create({
      product: superPlusProduct.id,
      unit_amount: 9990, // R$ 99,90 em centavos
      currency: 'brl',
      recurring: {
        interval: 'month'
      },
      metadata: {
        plan_name: 'Super Plus'
      }
    });

    console.log('✅ Plano Super Plus criado:');
    console.log(`   Product ID: ${superPlusProduct.id}`);
    console.log(`   Price ID: ${superPlusPrice.id}`);

    console.log('\n🎉 Todos os produtos foram criados com sucesso!');
    console.log('\n📝 Atualize o arquivo src/config/stripe.ts com os seguintes Price IDs:');
    console.log(`   START: '${startPrice.id}'`);
    console.log(`   PRO: '${proPrice.id}'`);
    console.log(`   SUPER_PLUS: '${superPlusPrice.id}'`);

  } catch (error) {
    console.error('❌ Erro ao criar produtos no Stripe:', error.message);
    if (error.type === 'StripeAuthenticationError') {
      console.error('Verifique se a chave secreta do Stripe está correta no arquivo .env');
    }
  }
}

// Executar o script
createStripeProducts();