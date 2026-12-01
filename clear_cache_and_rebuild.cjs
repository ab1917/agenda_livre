#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

function clearCache() {
  console.log('🧹 Limpando cache da aplicação...\n');
  
  try {
    // 1. Limpar arquivos compilados
    console.log('1️⃣ Removendo arquivos compilados...');
    const publicAssetsPath = path.join(__dirname, 'public', 'assets');
    
    if (fs.existsSync(publicAssetsPath)) {
      const files = fs.readdirSync(publicAssetsPath);
      files.forEach(file => {
        const filePath = path.join(publicAssetsPath, file);
        fs.unlinkSync(filePath);
        console.log(`   ✅ Removido: ${file}`);
      });
    } else {
      console.log('   ℹ️ Pasta public/assets não existe');
    }
    
    // 2. Limpar cache do Vite
    console.log('\n2️⃣ Limpando cache do Vite...');
    const viteCachePath = path.join(__dirname, 'node_modules', '.vite');
    
    if (fs.existsSync(viteCachePath)) {
      fs.rmSync(viteCachePath, { recursive: true, force: true });
      console.log('   ✅ Cache do Vite removido');
    } else {
      console.log('   ℹ️ Cache do Vite não existe');
    }
    
    // 3. Limpar dist
    console.log('\n3️⃣ Limpando pasta dist...');
    const distPath = path.join(__dirname, 'dist');
    
    if (fs.existsSync(distPath)) {
      fs.rmSync(distPath, { recursive: true, force: true });
      console.log('   ✅ Pasta dist removida');
    } else {
      console.log('   ℹ️ Pasta dist não existe');
    }
    
    // 4. Rebuild da aplicação
    console.log('\n4️⃣ Fazendo rebuild da aplicação...');
    console.log('   🔄 Executando: npm run build');
    
    try {
      execSync('npm run build', { stdio: 'inherit' });
      console.log('   ✅ Build concluído com sucesso!');
    } catch (buildError) {
      console.error('   ❌ Erro no build:', buildError.message);
      return false;
    }
    
    console.log('\n🎉 Cache limpo e aplicação rebuilded com sucesso!');
    console.log('\n📋 PRÓXIMOS PASSOS:');
    console.log('   1. Reinicie o servidor de desenvolvimento');
    console.log('   2. Teste a aplicação no navegador');
    console.log('   3. Verifique se os erros de get_user_plan_limits sumiram');
    
    return true;
    
  } catch (error) {
    console.error('❌ Erro ao limpar cache:', error);
    return false;
  }
}

// Verificar se a função existe antes de limpar cache
async function checkFunctionFirst() {
  console.log('🔍 Verificando se a função get_user_plan_limits existe...\n');
  
  try {
    const { createClient } = require('@supabase/supabase-js');
    require('dotenv').config();

    const supabase = createClient(
      process.env.VITE_SUPABASE_URL,
      process.env.VITE_SUPABASE_ANON_KEY
    );
    
    const { data, error } = await supabase
      .rpc('get_user_plan_limits', { user_id: '00000000-0000-0000-0000-000000000000' });
    
    if (error) {
      console.log('❌ Função ainda não existe!');
      console.log('   Erro:', error.message);
      console.log('\n🚨 EXECUTE PRIMEIRO:');
      console.log('   1. Abra o arquivo: EXECUTE_FUNCAO_SUPABASE.md');
      console.log('   2. Execute a função no Supabase Dashboard');
      console.log('   3. Depois execute este script novamente');
      return false;
    } else {
      console.log('✅ Função existe e funciona!');
      console.log('   Resultado:', data);
      return true;
    }
    
  } catch (err) {
    console.error('❌ Erro ao verificar função:', err);
    return false;
  }
}

// Executar verificação e limpeza
async function main() {
  const functionExists = await checkFunctionFirst();
  
  if (functionExists) {
    console.log('\n🔄 Prosseguindo com limpeza de cache...\n');
    clearCache();
  } else {
    console.log('\n⏸️ Aguardando criação da função no Supabase...');
  }
}

main();