require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function verifyConfigs() {
  console.log('🔍 Verificando configurações WhatsApp...\n');
  
  try {
    // Verificar todas as configurações
    console.log('1️⃣ Buscando todas as configurações...');
    const { data: allConfigs, error: configError } = await supabase
      .from('whatsapp_configs')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (configError) {
      console.error('❌ Erro ao buscar configurações:', configError);
      return;
    }
    
    console.log(`📊 Total de configurações encontradas: ${allConfigs?.length || 0}`);
    
    if (allConfigs && allConfigs.length > 0) {
      console.log('\n📋 Lista de configurações:');
      allConfigs.forEach((config, index) => {
        console.log(`\n   ${index + 1}. ID: ${config.id}`);
        console.log(`      Professional: ${config.professional_id}`);
        console.log(`      Instance: ${config.instance_id}`);
        console.log(`      Phone: ${config.phone_number || 'N/A'}`);
        console.log(`      Active: ${config.is_active}`);
        console.log(`      Created: ${config.created_at}`);
      });
    }
    
    // Verificar todas as conexões
    console.log('\n\n2️⃣ Buscando todas as conexões...');
    const { data: allConnections, error: connectionError } = await supabase
      .from('whatsapp_connection')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (connectionError) {
      console.error('❌ Erro ao buscar conexões:', connectionError);
      return;
    }
    
    console.log(`📊 Total de conexões encontradas: ${allConnections?.length || 0}`);
    
    if (allConnections && allConnections.length > 0) {
      console.log('\n📋 Lista de conexões:');
      allConnections.forEach((conn, index) => {
        console.log(`\n   ${index + 1}. ID: ${conn.id}`);
        console.log(`      Professional: ${conn.professional_id}`);
        console.log(`      Instance: ${conn.instance_name}`);
        console.log(`      Phone: ${conn.phone_number || 'N/A'}`);
        console.log(`      Status: ${conn.status}`);
        console.log(`      Created: ${conn.created_at}`);
      });
    }
    
    // Verificar correspondências
    console.log('\n\n3️⃣ Verificando correspondências...');
    const configInstances = new Set(allConfigs?.map(c => c.instance_id) || []);
    const connectionInstances = new Set(allConnections?.map(c => c.instance_name) || []);
    
    console.log(`\n🔗 Instâncias em configs: ${configInstances.size}`);
    console.log(`🔗 Instâncias em connections: ${connectionInstances.size}`);
    
    const onlyInConfigs = [...configInstances].filter(x => !connectionInstances.has(x));
    const onlyInConnections = [...connectionInstances].filter(x => !configInstances.has(x));
    const inBoth = [...configInstances].filter(x => connectionInstances.has(x));
    
    console.log(`\n📈 Análise:`);
    console.log(`   Apenas em configs: ${onlyInConfigs.length}`);
    console.log(`   Apenas em connections: ${onlyInConnections.length}`);
    console.log(`   Em ambas: ${inBoth.length}`);
    
    if (onlyInConfigs.length > 0) {
      console.log('\n🔸 Apenas em configs:');
      onlyInConfigs.forEach(instance => console.log(`   - ${instance}`));
    }
    
    if (onlyInConnections.length > 0) {
      console.log('\n🔸 Apenas em connections:');
      onlyInConnections.forEach(instance => console.log(`   - ${instance}`));
    }
    
    if (inBoth.length > 0) {
      console.log('\n✅ Em ambas as tabelas:');
      inBoth.forEach(instance => console.log(`   - ${instance}`));
    }
    
    // Verificar políticas RLS
    console.log('\n\n4️⃣ Verificando políticas RLS...');
    try {
      const { data: policies, error: policyError } = await supabase.rpc('exec_sql', {
        sql_query: `
          SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual 
          FROM pg_policies 
          WHERE tablename IN ('whatsapp_configs', 'whatsapp_connection')
          ORDER BY tablename, policyname;
        `
      });
      
      if (policyError) {
        console.log('⚠️ Não foi possível verificar políticas RLS:', policyError.message);
      } else {
        console.log('📋 Políticas RLS encontradas:', policies?.length || 0);
      }
    } catch (err) {
      console.log('⚠️ Erro ao verificar RLS:', err.message);
    }
    
  } catch (error) {
    console.error('❌ Erro durante a verificação:', error);
  }
}

// Executar verificação
verifyConfigs().then(() => {
  console.log('\n🔚 Verificação finalizada.');
  process.exit(0);
}).catch((error) => {
  console.error('❌ Erro fatal:', error);
  process.exit(1);
});