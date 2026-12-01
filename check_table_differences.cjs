require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

// Verificar variáveis de ambiente
console.log('🔧 Verificando variáveis de ambiente...');
console.log('VITE_SUPABASE_URL:', process.env.VITE_SUPABASE_URL ? 'Definida' : 'Não definida');
console.log('VITE_SUPABASE_ANON_KEY:', process.env.VITE_SUPABASE_ANON_KEY ? 'Definida' : 'Não definida');

if (!process.env.VITE_SUPABASE_URL || !process.env.VITE_SUPABASE_ANON_KEY) {
  console.error('❌ Variáveis de ambiente do Supabase não encontradas!');
  process.exit(1);
}

// Configurar cliente Supabase
const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function checkTableDifferences() {
  console.log('🔍 Verificando diferenças entre whatsapp_configs e whatsapp_connection...\n');
  
  try {
    // Buscar dados de ambas as tabelas
    const { data: configs, error: configError } = await supabase
      .from('whatsapp_configs')
      .select('professional_id, instance_id, is_active, created_at');
    
    const { data: connections, error: connectionError } = await supabase
      .from('whatsapp_connection')
      .select('professional_id, instance_name, status, created_at');
    
    if (configError) {
      console.error('❌ Erro ao buscar whatsapp_configs:', configError);
      return;
    }
    
    if (connectionError) {
      console.error('❌ Erro ao buscar whatsapp_connection:', connectionError);
      return;
    }
    
    console.log('📊 Resumo das tabelas:');
    console.log(`   whatsapp_configs: ${configs?.length || 0} registros`);
    console.log(`   whatsapp_connection: ${connections?.length || 0} registros\n`);
    
    // Mostrar instâncias em whatsapp_configs
    console.log('📋 Instâncias em whatsapp_configs:');
    if (configs && configs.length > 0) {
      configs.forEach((config, index) => {
        console.log(`   ${index + 1}. Professional: ${config.professional_id}`);
        console.log(`      Instance ID: ${config.instance_id}`);
        console.log(`      Active: ${config.is_active}`);
        console.log(`      Created: ${config.created_at}\n`);
      });
    } else {
      console.log('   Nenhuma instância encontrada\n');
    }
    
    // Mostrar instâncias em whatsapp_connection
    console.log('📋 Instâncias em whatsapp_connection:');
    if (connections && connections.length > 0) {
      connections.forEach((connection, index) => {
        console.log(`   ${index + 1}. Professional: ${connection.professional_id}`);
        console.log(`      Instance Name: ${connection.instance_name}`);
        console.log(`      Status: ${connection.status}`);
        console.log(`      Created: ${connection.created_at}\n`);
      });
    } else {
      console.log('   Nenhuma instância encontrada\n');
    }
    
    // Verificar diferenças
    if (configs && connections) {
      const configInstances = new Set(configs.map(c => c.instance_id));
      const connectionInstances = new Set(connections.map(c => c.instance_name));
      
      console.log('🔍 Análise de diferenças:');
      
      // Instâncias em configs mas não em connections
      const onlyInConfigs = configs.filter(c => !connectionInstances.has(c.instance_id));
      if (onlyInConfigs.length > 0) {
        console.log('\n❌ Instâncias em whatsapp_configs mas NÃO em whatsapp_connection:');
        onlyInConfigs.forEach(config => {
          console.log(`   - Professional: ${config.professional_id}`);
          console.log(`     Instance ID: ${config.instance_id}`);
        });
      }
      
      // Instâncias em connections mas não em configs
      const onlyInConnections = connections.filter(c => !configInstances.has(c.instance_name));
      if (onlyInConnections.length > 0) {
        console.log('\n❌ Instâncias em whatsapp_connection mas NÃO em whatsapp_configs:');
        onlyInConnections.forEach(connection => {
          console.log(`   - Professional: ${connection.professional_id}`);
          console.log(`     Instance Name: ${connection.instance_name}`);
        });
      }
      
      // Instâncias em ambas as tabelas
      const inBoth = configs.filter(c => connectionInstances.has(c.instance_id));
      if (inBoth.length > 0) {
        console.log('\n✅ Instâncias presentes em AMBAS as tabelas:');
        inBoth.forEach(config => {
          const connection = connections.find(c => c.instance_name === config.instance_id);
          console.log(`   - Professional: ${config.professional_id}`);
          console.log(`     Instance: ${config.instance_id}`);
          console.log(`     Config Active: ${config.is_active}`);
          console.log(`     Connection Status: ${connection?.status}`);
        });
      }
      
      console.log('\n📈 Estatísticas:');
      console.log(`   Total em configs: ${configs.length}`);
      console.log(`   Total em connections: ${connections.length}`);
      console.log(`   Apenas em configs: ${onlyInConfigs.length}`);
      console.log(`   Apenas em connections: ${onlyInConnections.length}`);
      console.log(`   Em ambas: ${inBoth.length}`);
    }
    
  } catch (error) {
    console.error('❌ Erro durante a verificação:', error);
  }
}

// Executar verificação
checkTableDifferences().then(() => {
  console.log('\n🔚 Verificação finalizada.');
  process.exit(0);
}).catch((error) => {
  console.error('❌ Erro fatal:', error);
  process.exit(1);
});