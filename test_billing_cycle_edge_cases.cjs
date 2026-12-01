const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

/**
 * Testa casos edge da lógica de cobrança para garantir que o mesmo dia do mês é mantido
 */
async function testBillingCycleEdgeCases() {
  console.log('🧪 Testando casos edge da lógica de cobrança...\n');
  
  const testCases = [
    {
      name: 'Pagamento dia 31 de janeiro → 28 de fevereiro (ano não bissexto)',
      lastPayment: '2025-01-31T10:00:00Z',
      period: 'monthly',
      expectedDay: 28,
      expectedMonth: 2
    },
    {
      name: 'Pagamento dia 31 de janeiro → 29 de fevereiro (ano bissexto)',
      lastPayment: '2024-01-31T10:00:00Z',
      period: 'monthly',
      expectedDay: 29,
      expectedMonth: 2
    },
    {
      name: 'Pagamento dia 30 de janeiro → 28 de fevereiro (ano não bissexto)',
      lastPayment: '2025-01-30T10:00:00Z',
      period: 'monthly',
      expectedDay: 28,
      expectedMonth: 2
    },
    {
      name: 'Pagamento dia 29 de janeiro → 29 de fevereiro (ano bissexto)',
      lastPayment: '2024-01-29T10:00:00Z',
      period: 'monthly',
      expectedDay: 29,
      expectedMonth: 2
    },
    {
      name: 'Pagamento dia 15 de janeiro → 15 de fevereiro (caso normal)',
      lastPayment: '2025-01-15T10:00:00Z',
      period: 'monthly',
      expectedDay: 15,
      expectedMonth: 2
    },
    {
      name: 'Pagamento dia 31 de março → 30 de abril',
      lastPayment: '2025-03-31T10:00:00Z',
      period: 'monthly',
      expectedDay: 30,
      expectedMonth: 4
    },
    {
      name: 'Pagamento dia 31 de maio → 30 de junho',
      lastPayment: '2025-05-31T10:00:00Z',
      period: 'monthly',
      expectedDay: 30,
      expectedMonth: 6
    },
    {
      name: 'Pagamento anual: 29 de fevereiro 2024 → 28 de fevereiro 2025',
      lastPayment: '2024-02-29T10:00:00Z',
      period: 'yearly',
      expectedDay: 28,
      expectedMonth: 2,
      expectedYear: 2025
    },
    {
      name: 'Pagamento anual: 31 de janeiro 2024 → 31 de janeiro 2025',
      lastPayment: '2024-01-31T10:00:00Z',
      period: 'yearly',
      expectedDay: 31,
      expectedMonth: 1,
      expectedYear: 2025
    }
  ];
  
  let passedTests = 0;
  let failedTests = 0;
  
  for (const testCase of testCases) {
    console.log(`📋 Testando: ${testCase.name}`);
    console.log(`   Data do último pagamento: ${testCase.lastPayment}`);
    
    try {
      const { data: nextBillingDate, error } = await supabase.rpc('calculate_next_billing_date', {
        last_payment_date: testCase.lastPayment,
        billing_period: testCase.period
      });
      
      if (error) {
        console.error(`   ❌ Erro na função: ${error.message}`);
        failedTests++;
        continue;
      }
      
      const resultDate = new Date(nextBillingDate);
      const resultDay = resultDate.getDate();
      const resultMonth = resultDate.getMonth() + 1; // JavaScript months are 0-indexed
      const resultYear = resultDate.getFullYear();
      
      console.log(`   Resultado: ${nextBillingDate}`);
      console.log(`   Dia calculado: ${resultDay}, Esperado: ${testCase.expectedDay}`);
      console.log(`   Mês calculado: ${resultMonth}, Esperado: ${testCase.expectedMonth}`);
      
      if (testCase.expectedYear) {
        console.log(`   Ano calculado: ${resultYear}, Esperado: ${testCase.expectedYear}`);
      }
      
      // Verificar se o resultado está correto
      const dayMatches = resultDay === testCase.expectedDay;
      const monthMatches = resultMonth === testCase.expectedMonth;
      const yearMatches = !testCase.expectedYear || resultYear === testCase.expectedYear;
      
      if (dayMatches && monthMatches && yearMatches) {
        console.log(`   ✅ PASSOU - Data calculada corretamente\n`);
        passedTests++;
      } else {
        console.log(`   ❌ FALHOU - Data não corresponde ao esperado\n`);
        failedTests++;
      }
      
    } catch (error) {
      console.error(`   ❌ Erro inesperado: ${error.message}\n`);
      failedTests++;
    }
  }
  
  // Teste adicional: verificar se a função mantém consistência em múltiplos ciclos
  console.log('🔄 Testando consistência em múltiplos ciclos...');
  
  try {
    let currentDate = '2025-01-31T10:00:00Z'; // Começar com 31 de janeiro
    const expectedDays = [28, 31, 30, 31, 30, 31]; // Fev, Mar, Abr, Mai, Jun, Jul
    
    for (let i = 0; i < 6; i++) {
      const { data: nextDate, error } = await supabase.rpc('calculate_next_billing_date', {
        last_payment_date: currentDate,
        billing_period: 'monthly'
      });
      
      if (error) {
        console.error(`   ❌ Erro no ciclo ${i + 1}: ${error.message}`);
        failedTests++;
        break;
      }
      
      const resultDate = new Date(nextDate);
      const resultDay = resultDate.getDate();
      const expectedDay = expectedDays[i];
      
      console.log(`   Ciclo ${i + 1}: ${currentDate} → ${nextDate}`);
      console.log(`   Dia: ${resultDay}, Esperado: ${expectedDay}`);
      
      if (resultDay === expectedDay) {
        console.log(`   ✅ Ciclo ${i + 1} correto`);
        passedTests++;
      } else {
        console.log(`   ❌ Ciclo ${i + 1} incorreto`);
        failedTests++;
      }
      
      currentDate = nextDate;
    }
    
  } catch (error) {
    console.error(`   ❌ Erro no teste de múltiplos ciclos: ${error.message}`);
    failedTests++;
  }
  
  // Resumo dos testes
  console.log('\n📊 Resumo dos testes:');
  console.log(`   ✅ Testes aprovados: ${passedTests}`);
  console.log(`   ❌ Testes falharam: ${failedTests}`);
  console.log(`   📝 Total de testes: ${passedTests + failedTests}`);
  
  if (failedTests === 0) {
    console.log('\n🎉 Todos os testes passaram! A lógica de cobrança está funcionando corretamente.');
  } else {
    console.log('\n⚠️ Alguns testes falharam. Verifique a implementação da função calculate_next_billing_date.');
  }
  
  // Teste de performance
  console.log('\n⚡ Testando performance...');
  const startTime = Date.now();
  
  for (let i = 0; i < 100; i++) {
    await supabase.rpc('calculate_next_billing_date', {
      last_payment_date: '2025-01-31T10:00:00Z',
      billing_period: 'monthly'
    });
  }
  
  const endTime = Date.now();
  const avgTime = (endTime - startTime) / 100;
  
  console.log(`   Tempo médio por cálculo: ${avgTime.toFixed(2)}ms`);
  
  if (avgTime < 50) {
    console.log('   ✅ Performance adequada');
  } else {
    console.log('   ⚠️ Performance pode ser melhorada');
  }
}

// Executar testes
testBillingCycleEdgeCases().catch(console.error);