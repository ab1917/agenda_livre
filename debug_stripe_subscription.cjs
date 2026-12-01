// Script para debugar assinatura específica do Stripe
const Stripe = require('stripe');
require('dotenv').config();

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const stripe = new Stripe(STRIPE_SECRET_KEY);

// IDs das assinaturas encontradas
const SUBSCRIPTION_IDS = [
  'sub_1RgUuiE6J8OSZPHg5o5gV0D5',
  'sub_1RfgarE6J8OSZPHgYo2BvuQi'
];

async function debugSubscriptions() {
  try {
    console.log('🔍 Debugando assinaturas do Stripe...');
    console.log('=' .repeat(60));
    
    for (const subId of SUBSCRIPTION_IDS) {
      console.log(`\n📋 Analisando assinatura: ${subId}`);
      console.log('-' .repeat(40));
      
      try {
        const subscription = await stripe.subscriptions.retrieve(subId, {
          expand: ['latest_invoice', 'customer', 'items.data.price']
        });
        
        console.log('✅ Dados completos da assinatura:');
        console.log(JSON.stringify(subscription, null, 2));
        
        console.log('\n📊 Resumo:');
        console.log(`   ID: ${subscription.id}`);
        console.log(`   Status: ${subscription.status}`);
        console.log(`   Customer: ${subscription.customer}`);
        console.log(`   Created: ${subscription.created}`);
        console.log(`   Current period start: ${subscription.current_period_start}`);
        console.log(`   Current period end: ${subscription.current_period_end}`);
        console.log(`   Cancel at period end: ${subscription.cancel_at_period_end}`);
        console.log(`   Canceled at: ${subscription.canceled_at}`);
        
        if (subscription.items && subscription.items.data.length > 0) {
          console.log('\n💰 Items da assinatura:');
          subscription.items.data.forEach((item, index) => {
            console.log(`   Item ${index + 1}:`);
            console.log(`     ID: ${item.id}`);
            console.log(`     Price ID: ${item.price.id}`);
            console.log(`     Price Amount: ${item.price.unit_amount}`);
            console.log(`     Price Currency: ${item.price.currency}`);
            console.log(`     Price Interval: ${item.price.recurring?.interval}`);
            console.log(`     Quantity: ${item.quantity}`);
          });
        }
        
        if (subscription.latest_invoice) {
          console.log('\n🧾 Última fatura:');
          console.log(`   ID: ${subscription.latest_invoice.id}`);
          console.log(`   Status: ${subscription.latest_invoice.status}`);
          console.log(`   Amount paid: ${subscription.latest_invoice.amount_paid}`);
          console.log(`   Period start: ${subscription.latest_invoice.period_start}`);
          console.log(`   Period end: ${subscription.latest_invoice.period_end}`);
        }
        
      } catch (error) {
        console.error(`❌ Erro ao buscar assinatura ${subId}:`, error.message);
      }
    }
    
    console.log('\n' + '=' .repeat(60));
    console.log('🔍 Debug concluído!');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

// Executar debug
debugSubscriptions();

module.exports = { debugSubscriptions };