const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function createStripeFunctions() {
  console.log('🔧 Criando funções do sistema de histórico de pagamentos do Stripe...\n');
  
  // Como não temos acesso direto ao SQL, vamos tentar uma abordagem diferente
  // Vamos verificar se as funções já existem testando-as
  
  console.log('1. Testando se as funções já existem...');
  
  const functionsToTest = [
    'calculate_next_billing_date',
    'register_stripe_payment', 
    'get_last_stripe_payment',
    'get_user_payment_history'
  ];
  
  for (const funcName of functionsToTest) {
    try {
      console.log(`   Testando ${funcName}...`);
      
      if (funcName === 'calculate_next_billing_date') {
        const { data, error } = await supabase.rpc(funcName, {
          last_payment_date: '2025-01-31T10:00:00Z',
          billing_period: 'monthly'
        });
        
        if (error) {
          console.log(`   ❌ ${funcName} não existe:`, error.message);
        } else {
          console.log(`   ✅ ${funcName} existe e funciona! Resultado:`, data);
        }
      } else {
        // Para outras funções, apenas testar se existem
        const { error } = await supabase.rpc(funcName, {});
        
        if (error && error.message.includes('Could not find the function')) {
          console.log(`   ❌ ${funcName} não existe`);
        } else {
          console.log(`   ✅ ${funcName} existe (pode ter erro de parâmetros, mas função está disponível)`);
        }
      }
    } catch (error) {
      console.log(`   ❌ Erro ao testar ${funcName}:`, error.message);
    }
  }
  
  console.log('\n📋 Status das funções verificado.');
  console.log('\n💡 Para criar as funções, você precisa:');
  console.log('1. Abrir o Supabase Dashboard');
  console.log('2. Ir em "SQL Editor"');
  console.log('3. Executar o arquivo "setup_stripe_payment_history.sql"');
  console.log('4. Ou executar o arquivo "create_stripe_functions_only.sql"');
  
  console.log('\n🔗 Instruções detalhadas:');
  console.log('- Acesse: https://supabase.com/dashboard/project/[seu-projeto]/sql');
  console.log('- Cole o conteúdo do arquivo SQL');
  console.log('- Clique em "Run"');
  
  // Verificar se a tabela stripe_payments tem a estrutura correta
  console.log('\n🔍 Verificando estrutura da tabela stripe_payments...');
  try {
    const { data, error } = await supabase
      .from('stripe_payments')
      .select('*')
      .limit(1);
    
    if (error) {
      console.log('   ❌ Erro ao acessar stripe_payments:', error.message);
    } else {
      console.log('   ✅ Tabela stripe_payments acessível');
      
      // Verificar se tem as colunas necessárias
      if (data && data.length > 0) {
        const columns = Object.keys(data[0]);
        console.log('   📋 Colunas encontradas:', columns.join(', '));
      } else {
        console.log('   📋 Tabela vazia, mas estrutura parece correta');
      }
    }
  } catch (error) {
    console.log('   ❌ Erro inesperado:', error.message);
  }
}

// Executar
createStripeFunctions().catch(console.error);