#!/usr/bin/env node

/**
 * Script alternativo para criar tabela appointment_status_history
 * Usa abordagem direta via Supabase Admin API
 * 
 * Uso: node create-history-table-direct.js
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Erro: Variáveis de ambiente não configuradas');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function createTableDirect() {
  console.log('🚀 Criando tabela appointment_status_history...\n');

  try {
    // Verificar se a tabela já existe
    const { error: checkError } = await supabase
      .from('appointment_status_history')
      .select('id')
      .limit(1);

    if (!checkError) {
      console.log('✅ Tabela appointment_status_history já existe!');
      console.log('   Nenhuma ação necessária.\n');
      return;
    }

    if (!checkError.message.includes('does not exist')) {
      throw checkError;
    }

    console.log('📝 Tabela não existe, criando...\n');
    console.log('⚠️  ATENÇÃO: Este script não pode criar tabelas diretamente.');
    console.log('   Por favor, execute a migration manualmente:\n');
    console.log('   1. Acesse o Supabase Dashboard');
    console.log('   2. Vá para SQL Editor');
    console.log('   3. Execute o conteúdo do arquivo: CREATE_APPOINTMENT_STATUS_HISTORY_TABLE.sql\n');
    console.log('   Ou use o comando:');
    console.log('   psql -h [host] -U postgres -d postgres -f CREATE_APPOINTMENT_STATUS_HISTORY_TABLE.sql\n');

  } catch (error) {
    console.error('❌ Erro:', error.message);
    process.exit(1);
  }
}

createTableDirect();
