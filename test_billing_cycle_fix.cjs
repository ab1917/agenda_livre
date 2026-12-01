const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

/**
 * Testa a nova lógica de ciclo de cobrança baseada no último pagamento
 */
async function testBillingCycleFix() {
  console.log('🔍 Testando nova lógica de ciclo de cobrança...\n');
  
  try {
    // Buscar alguns registros de plan_limits para testar
    const { data: planLimitsData, error } = await supabase
      .from('plan_limits')
      .select('*')
      .limit(5);
    
    if (error) {
      console.error('Erro ao buscar plan_limits:', error);
      return;
    }
    
    if (!planLimitsData || planLimitsData.length === 0) {
      console.log('Nenhum registro encontrado na tabela plan_limits');
      return;
    }
    
    console.log(`Encontrados ${planLimitsData.length} registros para testar:\n`);
    
    for (const planLimit of planLimitsData) {
      console.log(`📊 Testando usuário: ${planLimit.user_id}`);
      console.log(`   Plan ID: ${planLimit.plan_id}`);
      console.log(`   Created: ${planLimit.created_at}`);
      console.log(`   Updated: ${planLimit.updated_at}`);
      console.log(`   Current Period: ${planLimit.current_period_start} → ${planLimit.current_period_end}`);
      
      // Simular a nova lógica
      const result = simulateNewBillingLogic(planLimit);
      console.log(`   🔧 Nova lógica:`);
      console.log(`      Último pagamento detectado: ${result.lastPaymentDate}`);
      console.log(`      Próximo ciclo: ${result.nextPeriodStart} → ${result.nextPeriodEnd}`);
      console.log(`      Dias até próxima cobrança: ${result.daysUntilNextBilling}`);
      console.log(`      Mesmo dia do mês mantido: ${result.sameDayMaintained ? '✅' : '❌'}`);
      console.log('');
    }
    
  } catch (error) {
    console.error('Erro durante o teste:', error);
  }
}

/**
 * Simula a nova lógica de ciclo de cobrança
 */
function simulateNewBillingLogic(planLimit) {
  const now = new Date();
  
  // 1. Determinar data do último pagamento
  let lastPaymentDate = null;
  
  if (planLimit.current_period_start) {
    const startDate = new Date(planLimit.current_period_start);
    if (isValidDate(startDate)) {
      lastPaymentDate = startDate;
    }
  }
  
  if (!lastPaymentDate && planLimit.created_at) {
    const createdDate = new Date(planLimit.created_at);
    if (isValidDate(createdDate)) {
      lastPaymentDate = createdDate;
    }
  }
  
  if (!lastPaymentDate) {
    lastPaymentDate = now;
  }
  
  // 2. Calcular próximo ciclo mantendo o mesmo dia do mês
  const paymentDay = lastPaymentDate.getDate();
  let nextBillingDate = new Date(lastPaymentDate);
  
  // Avançar mês a mês até encontrar uma data futura
  while (nextBillingDate <= now) {
    nextBillingDate = addMonths(nextBillingDate, 1);
    
    // Ajustar para o mesmo dia do mês
    const targetMonth = nextBillingDate.getMonth();
    const targetYear = nextBillingDate.getFullYear();
    const lastDayOfTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
    const adjustedDay = Math.min(paymentDay, lastDayOfTargetMonth);
    
    nextBillingDate = new Date(targetYear, targetMonth, adjustedDay);
  }
  
  const nextPeriodStart = addMonths(nextBillingDate, -1);
  const daysUntilNextBilling = Math.ceil((nextBillingDate - now) / (1000 * 60 * 60 * 24));
  
  // Verificar se o mesmo dia do mês foi mantido
  const sameDayMaintained = nextBillingDate.getDate() === paymentDay;
  
  return {
    lastPaymentDate: lastPaymentDate.toISOString(),
    nextPeriodStart: nextPeriodStart.toISOString(),
    nextPeriodEnd: nextBillingDate.toISOString(),
    daysUntilNextBilling,
    sameDayMaintained
  };
}

/**
 * Verifica se uma data é válida
 */
function isValidDate(date) {
  return date instanceof Date && !isNaN(date) && date.getFullYear() > 1970;
}

/**
 * Adiciona meses a uma data
 */
function addMonths(date, months) {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
}

// Executar o teste
testBillingCycleFix();