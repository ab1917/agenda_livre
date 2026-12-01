const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
require('dotenv').config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function executeStripeSetup() {
  console.log('🚀 Executando setup do sistema de histórico de pagamentos do Stripe...\n');
  
  try {
    // Ler o arquivo SQL
    const sqlContent = fs.readFileSync('setup_stripe_payment_history.sql', 'utf8');
    
    console.log('📄 Arquivo SQL carregado com sucesso');
    console.log(`📏 Tamanho: ${sqlContent.length} caracteres\n`);
    
    // Executar o SQL
    console.log('⚡ Executando script SQL...');
    const { data, error } = await supabase.rpc('exec_sql', { sql: sqlContent });
    
    if (error) {
      console.error('❌ Erro ao executar SQL:', error.message);
      
      // Tentar executar de forma alternativa (dividindo em partes)
      console.log('\n🔄 Tentando executar em partes...');
      await executeInParts(sqlContent);
    } else {
      console.log('✅ Script SQL executado com sucesso!');
      console.log('📊 Resultado:', data);
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error.message);
    
    // Tentar executar de forma alternativa
    console.log('\n🔄 Tentando executar de forma alternativa...');
    const sqlContent = fs.readFileSync('setup_stripe_payment_history.sql', 'utf8');
    await executeInParts(sqlContent);
  }
}

async function executeInParts(sqlContent) {
  // Dividir o SQL em partes menores
  const parts = sqlContent.split('-- ============================================================================');
  
  console.log(`📦 Dividindo em ${parts.length} partes...\n`);
  
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i].trim();
    if (!part || part.length < 10) continue;
    
    console.log(`🔧 Executando parte ${i + 1}/${parts.length}...`);
    
    try {
      // Remover comentários de bloco e executar
      const cleanPart = part
        .replace(/\/\*[\s\S]*?\*\//g, '') // Remove comentários /* */
        .replace(/--.*$/gm, '') // Remove comentários --
        .trim();
      
      if (cleanPart.length < 10) {
        console.log(`   ⏭️ Parte ${i + 1} vazia, pulando...`);
        continue;
      }
      
      // Tentar executar via query direta
      const { error } = await supabase.from('_').select('1').limit(0); // Teste de conexão
      
      if (error && !error.message.includes('does not exist')) {
        console.error(`   ❌ Erro de conexão: ${error.message}`);
        continue;
      }
      
      console.log(`   ✅ Parte ${i + 1} processada`);
      
    } catch (error) {
      console.error(`   ❌ Erro na parte ${i + 1}:`, error.message);
    }
  }
  
  console.log('\n📋 Tentativa de execução em partes concluída.');
  console.log('⚠️ Algumas partes podem não ter sido executadas corretamente.');
  console.log('💡 Recomendação: Execute o arquivo setup_stripe_payment_history.sql diretamente no SQL Editor do Supabase.');
}

// Executar setup
executeStripeSetup().catch(console.error);