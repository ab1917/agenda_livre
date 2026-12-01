#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkWhatsAppTables() {
  console.log('🔍 Verificando estrutura das tabelas WhatsApp...\n');

  const tables = [
    'whatsapp_connection',
    'whatsapp_configs', 
    'automation_logs'
  ];

  for (const tableName of tables) {
    console.log(`📋 Verificando tabela: ${tableName}`);
    
    try {
      // Verificar se a tabela existe fazendo uma query simples
      const { data, error, count } = await supabase
        .from(tableName)
        .select('*', { count: 'exact', head: true });

      if (error) {
        console.log(`❌ Tabela ${tableName} não existe ou erro: ${error.message}`);
        continue;
      }

      console.log(`✅ Tabela ${tableName} existe (${count || 0} registros)`);

      // Verificar estrutura da tabela usando uma query de informações do schema
      const { data: columns, error: schemaError } = await supabase
        .rpc('get_table_columns', { table_name: tableName })
        .single();

      if (schemaError) {
        // Se a função RPC não existir, vamos tentar uma abordagem alternativa
        console.log(`⚠️  Não foi possível obter detalhes da estrutura de ${tableName}`);
        
        // Tentar obter uma amostra dos dados para ver as colunas
        const { data: sample } = await supabase
          .from(tableName)
          .select('*')
          .limit(1);

        if (sample && sample.length > 0) {
          console.log(`   Colunas detectadas: ${Object.keys(sample[0]).join(', ')}`);
        }
      } else {
        console.log(`   Estrutura: ${JSON.stringify(columns, null, 2)}`);
      }

    } catch (err) {
      console.log(`❌ Erro ao verificar ${tableName}: ${err.message}`);
    }
    
    console.log('');
  }

  // Verificar se existem índices importantes
  console.log('🔍 Verificando índices importantes...');
  
  try {
    // Esta query pode não funcionar dependendo das permissões
    const { data: indexes, error } = await supabase
      .from('pg_indexes')
      .select('*')
      .in('tablename', tables);

    if (!error && indexes) {
      console.log(`✅ Encontrados ${indexes.length} índices nas tabelas WhatsApp`);
      indexes.forEach(idx => {
        console.log(`   ${idx.tablename}.${idx.indexname}`);
      });
    } else {
      console.log('⚠️  Não foi possível verificar índices (permissões limitadas)');
    }
  } catch (err) {
    console.log('⚠️  Não foi possível verificar índices:', err.message);
  }

  console.log('\n✅ Verificação de estrutura concluída!');
}

// Função auxiliar para criar a função RPC se não existir
async function createTableColumnsFunction() {
  const functionSQL = `
    CREATE OR REPLACE FUNCTION get_table_columns(table_name text)
    RETURNS json AS $$
    BEGIN
      RETURN (
        SELECT json_agg(
          json_build_object(
            'column_name', column_name,
            'data_type', data_type,
            'is_nullable', is_nullable,
            'column_default', column_default
          )
        )
        FROM information_schema.columns 
        WHERE table_name = $1
        AND table_schema = 'public'
      );
    END;
    $$ LANGUAGE plpgsql;
  `;

  try {
    const { error } = await supabase.rpc('exec_sql', { sql: functionSQL });
    if (!error) {
      console.log('✅ Função auxiliar criada com sucesso');
    }
  } catch (err) {
    console.log('⚠️  Não foi possível criar função auxiliar');
  }
}

if (require.main === module) {
  createTableColumnsFunction().then(() => {
    checkWhatsAppTables().catch(console.error);
  });
}

module.exports = { checkWhatsAppTables };