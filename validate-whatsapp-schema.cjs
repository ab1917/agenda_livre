#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Schema esperado baseado no design
const expectedSchema = {
  whatsapp_connection: [
    'id', 'instance_name', 'professional_id', 'professional_name', 
    'status', 'phone_number', 'qr_code', 'evolution_api_url', 
    'evolution_api_key', 'last_connected_at', 'error_message', 
    'created_at', 'updated_at'
  ],
  whatsapp_configs: [
    'id', 'professional_id', 'instance_id', 'is_active', 
    'confirmation_enabled', 'reminder_enabled', 'confirmation_delay_minutes',
    'reminder_delay_hours', 'confirmation_template', 'reminder_template',
    'webhook_url', 'created_at', 'updated_at'
  ],
  automation_logs: [
    'id', 'instance_name', 'professional_id', 'appointment_id',
    'event_type', 'status', 'phone_number', 'message_content',
    'message_id', 'error_message', 'event_data', 'created_at'
  ]
};

async function validateSchema() {
  console.log('🔍 Validando schema das tabelas WhatsApp...\n');

  for (const [tableName, expectedColumns] of Object.entries(expectedSchema)) {
    console.log(`📋 Validando ${tableName}:`);
    
    try {
      // Obter uma amostra para ver as colunas atuais
      const { data: sample } = await supabase
        .from(tableName)
        .select('*')
        .limit(1);

      let actualColumns = [];
      if (sample && sample.length > 0) {
        actualColumns = Object.keys(sample[0]);
      } else {
        // Se não há dados, tentar inserir e deletar um registro de teste
        const testData = {};
        expectedColumns.forEach(col => {
          if (col === 'id') testData[col] = crypto.randomUUID();
          else if (col.includes('_at')) testData[col] = new Date().toISOString();
          else if (col.includes('_enabled')) testData[col] = true;
          else if (col.includes('_id')) testData[col] = crypto.randomUUID();
          else testData[col] = 'test';
        });

        const { data, error } = await supabase
          .from(tableName)
          .insert(testData)
          .select()
          .single();

        if (!error && data) {
          actualColumns = Object.keys(data);
          // Deletar o registro de teste
          await supabase.from(tableName).delete().eq('id', data.id);
        }
      }

      // Comparar colunas
      const missingColumns = expectedColumns.filter(col => !actualColumns.includes(col));
      const extraColumns = actualColumns.filter(col => !expectedColumns.includes(col));

      if (missingColumns.length === 0 && extraColumns.length === 0) {
        console.log(`   ✅ Schema correto (${actualColumns.length} colunas)`);
      } else {
        console.log(`   ⚠️  Schema com diferenças:`);
        if (missingColumns.length > 0) {
          console.log(`      Colunas faltando: ${missingColumns.join(', ')}`);
        }
        if (extraColumns.length > 0) {
          console.log(`      Colunas extras: ${extraColumns.join(', ')}`);
        }
      }

      console.log(`   📝 Colunas atuais: ${actualColumns.join(', ')}`);

    } catch (error) {
      console.log(`   ❌ Erro ao validar ${tableName}: ${error.message}`);
    }
    
    console.log('');
  }

  // Verificar RLS (Row Level Security)
  console.log('🔒 Verificando Row Level Security...');
  
  try {
    // Tentar acessar dados com usuário anônimo (deve falhar se RLS estiver ativo)
    const anonSupabase = createClient(
      process.env.VITE_SUPABASE_URL,
      process.env.VITE_SUPABASE_ANON_KEY
    );

    for (const tableName of Object.keys(expectedSchema)) {
      const { data, error } = await anonSupabase
        .from(tableName)
        .select('*')
        .limit(1);

      if (error && error.code === 'PGRST301') {
        console.log(`   ✅ RLS ativo em ${tableName}`);
      } else if (error) {
        console.log(`   ⚠️  RLS status desconhecido em ${tableName}: ${error.message}`);
      } else {
        console.log(`   ❌ RLS não ativo em ${tableName} (dados acessíveis anonimamente)`);
      }
    }
  } catch (error) {
    console.log(`   ⚠️  Não foi possível verificar RLS: ${error.message}`);
  }

  console.log('\n✅ Validação de schema concluída!');
}

if (require.main === module) {
  validateSchema().catch(console.error);
}

module.exports = { validateSchema };