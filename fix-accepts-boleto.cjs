require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

// Configuração do Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Variáveis de ambiente SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY não encontradas');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function fixAcceptsBoletoColumn() {
  try {
    console.log('🔧 Corrigindo coluna accepts_boleto na tabela payment_settings...');
    
    // Lê o arquivo SQL de correção
    const sqlContent = fs.readFileSync('fix_accepts_boleto_column.sql', 'utf8');
    
    console.log('\n📝 Execute este SQL no Dashboard do Supabase (SQL Editor):');
    console.log('\n' + '='.repeat(80));
    console.log(sqlContent);
    console.log('='.repeat(80));
    
    console.log('\n📋 Instruções Rápidas:');
    console.log('1. Acesse: https://supabase.com/dashboard/project/oujlbmfqsgwsxddgualz/sql');
    console.log('2. Cole o SQL acima e clique em "Run"');
    console.log('3. Verifique se a coluna foi adicionada na saída do script');
    console.log('4. Teste novamente as configurações de pagamento');
    
    console.log('\n🎯 Comando SQL Direto (copie e cole):');
    console.log('ALTER TABLE payment_settings ADD COLUMN IF NOT EXISTS accepts_boleto BOOLEAN DEFAULT false;');
    
  } catch (err) {
    console.error('❌ Erro ao ler arquivo SQL:', err.message);
  }
}

fixAcceptsBoletoColumn();