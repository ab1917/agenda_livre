require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function simpleCheck() {
  console.log('🔍 Verificação simples das tabelas...\n');
  
  try {
    // Contar registros em whatsapp_configs
    console.log('1️⃣ Contando registros em whatsapp_configs...');
    const { count: configCount, error: configError } = await supabase
      .from('whatsapp_configs')
      .select('*', { count: 'exact', head: true });
    
    if (configError) {
      console.error('❌ Erro ao contar configs:', configError.message);
    } else {
      console.log(`✅ Total de configurações: ${configCount}`);
    }
    
    // Contar registros em whatsapp_connection
    console.log('\n2️⃣ Contando registros em whatsapp_connection...');
    const { count: connectionCount, error: connectionError } = await supabase
      .from('whatsapp_connection')
      .select('*', { count: 'exact', head: true });
    
    if (connectionError) {
      console.error('❌ Erro ao contar connections:', connectionError.message);
    } else {
      console.log(`✅ Total de conexões: ${connectionCount}`);
    }
    
    // Buscar algumas configurações para verificar
    console.log('\n3️⃣ Buscando primeiras 5 configurações...');
    const { data: sampleConfigs, error: sampleError } = await supabase
      .from('whatsapp_configs')
      .select('professional_id, instance_id, is_active')
      .limit(5);
    
    if (sampleError) {
      console.error('❌ Erro ao buscar sample configs:', sampleError.message);
    } else {
      console.log(`📋 Configurações encontradas: ${sampleConfigs?.length || 0}`);
      if (sampleConfigs && sampleConfigs.length > 0) {
        sampleConfigs.forEach((config, index) => {
          console.log(`   ${index + 1}. ${config.professional_id} -> ${config.instance_id} (${config.is_active ? 'ativo' : 'inativo'})`);
        });
      }
    }
    
    // Buscar algumas conexões para verificar
    console.log('\n4️⃣ Buscando primeiras 5 conexões...');
    const { data: sampleConnections, error: sampleConnError } = await supabase
      .from('whatsapp_connection')
      .select('professional_id, instance_name, status')
      .limit(5);
    
    if (sampleConnError) {
      console.error('❌ Erro ao buscar sample connections:', sampleConnError.message);
    } else {
      console.log(`📋 Conexões encontradas: ${sampleConnections?.length || 0}`);
      if (sampleConnections && sampleConnections.length > 0) {
        sampleConnections.forEach((conn, index) => {
          console.log(`   ${index + 1}. ${conn.professional_id} -> ${conn.instance_name} (${conn.status})`);
        });
      }
    }
    
    // Verificar se há correspondências
    if (sampleConfigs && sampleConnections) {
      console.log('\n5️⃣ Verificando correspondências...');
      const configInstances = sampleConfigs.map(c => c.instance_id);
      const connectionInstances = sampleConnections.map(c => c.instance_name);
      
      const matches = configInstances.filter(instance => 
        connectionInstances.includes(instance)
      );
      
      console.log(`🔗 Correspondências encontradas: ${matches.length}`);
      if (matches.length > 0) {
        matches.forEach(match => {
          console.log(`   ✅ ${match}`);
        });
      }
    }
    
  } catch (error) {
    console.error('❌ Erro durante a verificação:', error);
  }
}

// Executar verificação
simpleCheck().then(() => {
  console.log('\n🔚 Verificação simples finalizada.');
  process.exit(0);
}).catch((error) => {
  console.error('❌ Erro fatal:', error);
  process.exit(1);
});