const fs = require('fs');
const path = require('path');

console.log('\n🔧 CORREÇÃO DA COLUNA accepts_pix\n');
console.log('===============================================');
console.log('ERRO: Could not find the \'accepts_pix\' column of \'payment_settings\' in the schema cache');
console.log('===============================================\n');

try {
  const sqlContent = fs.readFileSync(path.join(__dirname, 'fix_accepts_pix_column.sql'), 'utf8');
  
  console.log('📋 INSTRUÇÕES PARA CORRIGIR O ERRO:\n');
  console.log('1. Acesse o Dashboard do Supabase: https://supabase.com/dashboard');
  console.log('2. Selecione seu projeto');
  console.log('3. Vá para "SQL Editor" no menu lateral');
  console.log('4. Cole e execute o SQL abaixo:\n');
  
  console.log('📄 SQL PARA EXECUTAR:');
  console.log('=' .repeat(50));
  console.log(sqlContent);
  console.log('=' .repeat(50));
  
  console.log('\n✅ APÓS EXECUTAR O SQL:');
  console.log('- A coluna \'accepts_pix\' será adicionada à tabela \'payment_settings\'');
  console.log('- O erro será resolvido e você poderá salvar as configurações de pagamento');
  console.log('- A aplicação funcionará normalmente\n');
  
  console.log('📁 ARQUIVOS RELACIONADOS:');
  console.log('- fix_accepts_pix_column.sql (script de correção)');
  console.log('- PAYMENT_SETTINGS_SQL.sql (estrutura completa da tabela)');
  console.log('- FIX_ACCEPTS_BOLETO_README.md (documentação similar)\n');
  
} catch (error) {
  console.error('❌ Erro ao ler o arquivo SQL:', error.message);
  console.log('\n🔧 COMANDO SQL ALTERNATIVO:');
  console.log('ALTER TABLE payment_settings ADD COLUMN IF NOT EXISTS accepts_pix BOOLEAN DEFAULT true;');
}

console.log('🚀 Execute este script sempre que precisar das instruções!');
console.log('   Comando: node fix-accepts-pix.cjs\n');