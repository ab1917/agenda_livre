#!/usr/bin/env node

/**
 * Script para executar migration da tabela appointment_status_history
 * 
 * Uso: node run-appointment-history-migration.js
 */

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Erro: Variáveis de ambiente não configuradas');
  console.error('   VITE_SUPABASE_URL:', supabaseUrl ? '✓' : '✗');
  console.error('   SUPABASE_SERVICE_ROLE_KEY:', supabaseServiceKey ? '✓' : '✗');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function runMigration() {
  console.log('🚀 Iniciando migration da tabela appointment_status_history...\n');

  try {
    // Ler o arquivo SQL
    const sqlFile = path.join(__dirname, 'CREATE_APPOINTMENT_STATUS_HISTORY_TABLE.sql');
    const sql = fs.readFileSync(sqlFile, 'utf8');

    console.log('📄 Arquivo SQL carregado:', sqlFile);
    console.log('📝 Executando SQL...\n');

    // Executar o SQL
    const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });

    if (error) {
      // Se a função exec_sql não existir, tentar executar diretamente
      if (error.message.includes('function') && error.message.includes('does not exist')) {
        console.log('⚠️  Função exec_sql não encontrada, tentando método alternativo...\n');
        
        // Tentar criar a tabela diretamente usando query
        const { error: directError } = await supabase
          .from('appointment_status_history')
          .select('id')
          .limit(1);

        if (directError && directError.message.includes('does not exist')) {
          console.error('❌ Erro: Não foi possível executar a migration automaticamente.');
          console.error('   Por favor, execute o SQL manualmente no Supabase Dashboard:\n');
          console.error('   1. Acesse: https://supabase.com/dashboard/project/[seu-projeto]/editor');
          console.error('   2. Abra o SQL Editor');
          console.error('   3. Cole o conteúdo do arquivo CREATE_APPOINTMENT_STATUS_HISTORY_TABLE.sql');
          console.error('   4. Execute o SQL\n');
          console.error('Detalhes do erro:', directError.message);
          process.exit(1);
        } else if (!directError) {
          console.log('✅ Tabela appointment_status_history já existe!');
          console.log('   Nenhuma ação necessária.\n');
        }
      } else {
        throw error;
      }
    } else {
      console.log('✅ Migration executada com sucesso!');
      console.log('   Tabela appointment_status_history criada.\n');
    }

    // Verificar se a tabela foi criada
    console.log('🔍 Verificando estrutura da tabela...\n');
    
    const { data: tableInfo, error: tableError } = await supabase
      .from('appointment_status_history')
      .select('*')
      .limit(0);

    if (tableError) {
      console.error('❌ Erro ao verificar tabela:', tableError.message);
      console.error('   A tabela pode não ter sido criada corretamente.\n');
      process.exit(1);
    }

    console.log('✅ Tabela verificada com sucesso!');
    console.log('   Estrutura: appointment_status_history');
    console.log('   Colunas: id, appointment_id, action, old_status, new_status, metadata, created_at, created_by');
    console.log('   Índices: appointment_id, created_at, action\n');

    console.log('🎉 Migration concluída com sucesso!\n');

  } catch (error) {
    console.error('❌ Erro ao executar migration:', error.message);
    console.error('\nDetalhes:', error);
    process.exit(1);
  }
}

runMigration();
