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

async function createPaymentSettingsTable() {
  try {
    console.log('🔧 Criando/Atualizando tabela payment_settings no Supabase...');
    
    // Lê o arquivo SQL
    const sqlContent = fs.readFileSync('PAYMENT_SETTINGS_SQL.sql', 'utf8');
    
    // Como o Supabase não permite execução direta de DDL via cliente JavaScript,
    // vamos mostrar o SQL para execução manual no Dashboard do Supabase
    console.log('\n📝 Execute este SQL no Dashboard do Supabase (SQL Editor):');
    console.log('\n' + '='.repeat(60));
    console.log(sqlContent);
    console.log('='.repeat(60));
    
    console.log('\n📋 Instruções:');
    console.log('1. Acesse o Dashboard do Supabase: https://supabase.com/dashboard');
    console.log('2. Selecione seu projeto: oujlbmfqsgwsxddgualz');
    console.log('3. Vá para SQL Editor');
    console.log('4. Cole o SQL acima e execute');
    console.log('5. Teste novamente as configurações de pagamento');
    
    console.log('\n⚠️  IMPORTANTE:');
    console.log('   Se a tabela já existir, você pode precisar adicionar apenas as colunas que faltam.');
    console.log('   Neste caso, execute apenas:');
    console.log('   ALTER TABLE payment_settings ADD COLUMN IF NOT EXISTS accepts_boleto BOOLEAN DEFAULT false;');
    
  } catch (err) {
    console.error('❌ Erro ao ler arquivo SQL:', err.message);
  }
}

createPaymentSettingsTable();