const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Configuração do Supabase com service role key
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Variáveis de ambiente não encontradas!');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function checkTableStructure() {
  console.log('🔍 Verificando estrutura das tabelas WhatsApp...');
  
  try {
    // 1. Verificar estrutura da tabela whatsapp_configs
    console.log('\n1️⃣ Estrutura da tabela whatsapp_configs:');
    const { data: configs, error: configError } = await supabase
      .from('whatsapp_configs')
      .select('*')
      .limit(1);
    
    if (configError) {
      console.log('❌ Erro ao acessar whatsapp_configs:', configError.message);
    } else {
      if (configs && configs.length > 0) {
        console.log('✅ Campos disponíveis em whatsapp_configs:');
        Object.keys(configs[0]).forEach(key => {
          console.log(`   - ${key}: ${typeof configs[0][key]} (${configs[0][key]})`);
        });
      } else {
        console.log('⚠️ Nenhum registro encontrado em whatsapp_configs');
      }
    }
    
    // 2. Verificar estrutura da tabela whatsapp_connection
    console.log('\n2️⃣ Estrutura da tabela whatsapp_connection:');
    const { data: connections, error: connError } = await supabase
      .from('whatsapp_connection')
      .select('*')
      .limit(1);
    
    if (connError) {
      console.log('❌ Erro ao acessar whatsapp_connection:', connError.message);
    } else {
      if (connections && connections.length > 0) {
        console.log('✅ Campos disponíveis em whatsapp_connection:');
        Object.keys(connections[0]).forEach(key => {
          console.log(`   - ${key}: ${typeof connections[0][key]} (${connections[0][key]})`);
        });
      } else {
        console.log('⚠️ Nenhum registro encontrado em whatsapp_connection');
      }
    }
    
    // 3. Tentar criar uma configuração mínima
    console.log('\n3️⃣ Tentando criar configuração mínima...');
    const professionalId = '87aebc36-62b9-4481-bb3b-4b997b8149b2';
    const instanceId = 'prof_7498c2be_af39_4e8b_b087_2a08a15cbb47';
    
    const minimalConfig = {
      professional_id: professionalId,
      instance_id: instanceId,
      is_active: true
    };
    
    const { data: created, error: createError } = await supabase
      .from('whatsapp_configs')
      .insert(minimalConfig)
      .select()
      .single();
    
    if (createError) {
      console.log('❌ Erro ao criar configuração mínima:', createError.message);
      
      // Tentar com apenas os campos obrigatórios
      console.log('\n🔄 Tentando com campos ainda mais básicos...');
      const basicConfig = {
        professional_id: professionalId,
        instance_id: instanceId
      };
      
      const { data: basicCreated, error: basicError } = await supabase
        .from('whatsapp_configs')
        .insert(basicConfig)
        .select()
        .single();
      
      if (basicError) {
        console.log('❌ Erro ao criar configuração básica:', basicError.message);
      } else {
        console.log('✅ Configuração básica criada:', basicCreated);
      }
    } else {
      console.log('✅ Configuração mínima criada:', created);
    }
    
    // 4. Verificar novamente com anon key
    console.log('\n4️⃣ Verificando acesso com anon key após criação...');
    const anonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
    const anonClient = createClient(supabaseUrl, anonKey);
    
    const { data: anonTest, error: anonError } = await anonClient
      .from('whatsapp_configs')
      .select('*')
      .eq('professional_id', professionalId);
    
    if (anonError) {
      console.log('❌ Erro no acesso com anon key:', anonError.message);
    } else {
      console.log('✅ Acesso com anon key:', anonTest?.length || 0, 'registros encontrados');
      if (anonTest && anonTest.length > 0) {
        console.log('   Configuração encontrada:', anonTest[0]);
      }
    }
    
    console.log('\n🎉 Verificação concluída!');
    
  } catch (error) {
    console.error('❌ Erro durante verificação:', error);
  }
}

// Executar
checkTableStructure().catch(console.error);