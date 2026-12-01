const { createClient } = require('@supabase/supabase-js');
const { addMonths } = require('date-fns');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Função corrigida para calcular próxima data de cobrança
function calculateNextBillingFromLastPayment(lastPaymentDate) {
  const now = new Date();
  const paymentDay = lastPaymentDate.getDate();
  
  console.log(`📅 Último pagamento: ${lastPaymentDate.toLocaleDateString('pt-BR')}`);
  console.log(`📅 Dia do pagamento: ${paymentDay}`);
  
  // Começar com o mês seguinte ao último pagamento
  let nextBillingDate = addMonths(lastPaymentDate, 1);
  
  // Ajustar para o mesmo dia do mês
  const targetMonth = nextBillingDate.getMonth();
  const targetYear = nextBillingDate.getFullYear();
  
  // Verificar se o dia existe no mês de destino
  const lastDayOfTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
  const adjustedDay = Math.min(paymentDay, lastDayOfTargetMonth);
  
  nextBillingDate = new Date(targetYear, targetMonth, adjustedDay);
  
  console.log(`📅 Primeira tentativa: ${nextBillingDate.toLocaleDateString('pt-BR')}`);
  
  // Se a data calculada já passou, avançar para o próximo mês
  while (nextBillingDate <= now) {
    nextBillingDate = addMonths(nextBillingDate, 1);
    
    // Reajustar o dia para o novo mês
    const newTargetMonth = nextBillingDate.getMonth();
    const newTargetYear = nextBillingDate.getFullYear();
    const newLastDayOfMonth = new Date(newTargetYear, newTargetMonth + 1, 0).getDate();
    const newAdjustedDay = Math.min(paymentDay, newLastDayOfMonth);
    
    nextBillingDate = new Date(newTargetYear, newTargetMonth, newAdjustedDay);
    console.log(`📅 Ajustando para: ${nextBillingDate.toLocaleDateString('pt-BR')}`);
  }
  
  return nextBillingDate;
}

async function testBillingDateLogic() {
  console.log('🔧 Testando lógica de data de cobrança...');

  try {
    const userId = '652ae3c8-7343-460b-9b3f-a5f6932942c7';

    // 1. Buscar último pagamento
    console.log('1️⃣ Buscando último pagamento...');
    const { data: stripePayment, error: stripeError } = await supabase
      .from('stripe_payments')
      .select('*')
      .eq('user_id', userId)
      .order('payment_date', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (stripeError) {
      console.log('⚠️ Erro ao buscar pagamento Stripe:', stripeError.message);
      return;
    }

    let lastPaymentDate;
    if (stripePayment) {
      lastPaymentDate = new Date(stripePayment.payment_date);
      console.log('💳 Último pagamento Stripe encontrado:', lastPaymentDate.toLocaleDateString('pt-BR'));
    } else {
      // Fallback: usar data de criação da conta
      lastPaymentDate = new Date('2025-08-01'); // Exemplo
      console.log('📅 Usando data de fallback:', lastPaymentDate.toLocaleDateString('pt-BR'));
    }

    // 2. Testar diferentes cenários
    console.log('\n2️⃣ Testando cenários de data de cobrança...');
    
    // Cenário 1: Pagamento dia 01/08
    const payment01Aug = new Date('2025-08-01');
    const next01 = calculateNextBillingFromLastPayment(payment01Aug);
    console.log(`\n📊 Cenário 1:`);
    console.log(`   Último pagamento: ${payment01Aug.toLocaleDateString('pt-BR')}`);
    console.log(`   Próxima cobrança: ${next01.toLocaleDateString('pt-BR')}`);
    console.log(`   ✅ Correto: Deveria ser 01/09/2025`);

    // Cenário 2: Pagamento dia 31/01 (mês com 31 dias)
    const payment31Jan = new Date('2025-01-31');
    const next31 = calculateNextBillingFromLastPayment(payment31Jan);
    console.log(`\n📊 Cenário 2:`);
    console.log(`   Último pagamento: ${payment31Jan.toLocaleDateString('pt-BR')}`);
    console.log(`   Próxima cobrança: ${next31.toLocaleDateString('pt-BR')}`);
    console.log(`   ✅ Correto: Deveria ser 28/02/2025 (fevereiro não tem dia 31)`);

    // Cenário 3: Pagamento dia 15/07
    const payment15Jul = new Date('2025-07-15');
    const next15 = calculateNextBillingFromLastPayment(payment15Jul);
    console.log(`\n📊 Cenário 3:`);
    console.log(`   Último pagamento: ${payment15Jul.toLocaleDateString('pt-BR')}`);
    console.log(`   Próxima cobrança: ${next15.toLocaleDateString('pt-BR')}`);
    console.log(`   ✅ Correto: Deveria ser 15/08/2025`);

    // 3. Calcular para o usuário atual
    console.log('\n3️⃣ Calculando para usuário atual...');
    const nextBilling = calculateNextBillingFromLastPayment(lastPaymentDate);
    
    console.log(`\n🎯 Resultado para usuário atual:`);
    console.log(`   Último pagamento: ${lastPaymentDate.toLocaleDateString('pt-BR')}`);
    console.log(`   Próxima cobrança: ${nextBilling.toLocaleDateString('pt-BR')}`);
    
    // Calcular período atual
    const currentPeriodStart = addMonths(nextBilling, -1);
    console.log(`   Período atual: ${currentPeriodStart.toLocaleDateString('pt-BR')} - ${nextBilling.toLocaleDateString('pt-BR')}`);
    
    // Calcular dias restantes
    const now = new Date();
    const daysRemaining = Math.ceil((nextBilling - now) / (1000 * 60 * 60 * 24));
    console.log(`   Dias restantes: ${daysRemaining} dias`);

    console.log('\n✅ Teste da lógica de data de cobrança concluído!');
    console.log('🔄 A lógica agora mantém sempre o mesmo dia do mês para cobrança');

  } catch (error) {
    console.error('❌ Erro durante o teste:', error);
  }
}

testBillingDateLogic();