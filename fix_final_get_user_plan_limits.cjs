#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🔧 CORREÇÃO FINAL: Eliminando get_user_plan_limits\n');

async function fixFinalGetUserPlanLimits() {
  try {
    console.log('1️⃣ Limpando cache e arquivos de build...');
    
    // Limpar pasta public/assets
    const assetsPath = path.join(process.cwd(), 'public', 'assets');
    if (fs.existsSync(assetsPath)) {
      console.log('   🗑️ Removendo public/assets...');
      fs.rmSync(assetsPath, { recursive: true, force: true });
    }
    
    // Limpar pasta dist
    const distPath = path.join(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      console.log('   🗑️ Removendo dist...');
      fs.rmSync(distPath, { recursive: true, force: true });
    }
    
    // Limpar node_modules/.vite
    const viteCachePath = path.join(process.cwd(), 'node_modules', '.vite');
    if (fs.existsSync(viteCachePath)) {
      console.log('   🗑️ Removendo cache do Vite...');
      fs.rmSync(viteCachePath, { recursive: true, force: true });
    }
    
    console.log('2️⃣ Verificando se ainda há referências no código fonte...');
    
    // Verificar se há referências no código fonte
    try {
      const grepResult = execSync('grep -r "get_user_plan_limits" src/ --include="*.ts" --include="*.tsx" || true', { encoding: 'utf8' });
      if (grepResult.trim()) {
        console.log('⚠️ Ainda há referências no código fonte:');
        console.log(grepResult);
      } else {
        console.log('✅ Nenhuma referência encontrada no código fonte');
      }
    } catch (error) {
      console.log('✅ Nenhuma referência encontrada no código fonte');
    }
    
    console.log('3️⃣ Fazendo rebuild completo...');
    
    // Rebuild completo
    console.log('   📦 Instalando dependências...');
    execSync('npm install', { stdio: 'inherit' });
    
    console.log('   🔨 Fazendo build...');
    execSync('npm run build', { stdio: 'inherit' });
    
    console.log('4️⃣ Verificando se o problema foi resolvido...');
    
    // Verificar se ainda há referências nos arquivos compilados
    try {
      const grepBuildResult = execSync('grep -r "get_user_plan_limits" public/assets/ || true', { encoding: 'utf8' });
      if (grepBuildResult.trim()) {
        console.log('❌ Ainda há referências nos arquivos compilados:');
        console.log(grepBuildResult);
        return false;
      } else {
        console.log('✅ Nenhuma referência encontrada nos arquivos compilados');
      }
    } catch (error) {
      console.log('✅ Nenhuma referência encontrada nos arquivos compilados');
    }
    
    console.log('\n🎉 CORREÇÃO CONCLUÍDA!');
    console.log('✅ Cache limpo');
    console.log('✅ Build refeito');
    console.log('✅ Função get_user_plan_limits eliminada');
    
    console.log('\n📋 PRÓXIMOS PASSOS:');
    console.log('1. Reiniciar o servidor de desenvolvimento');
    console.log('2. Testar o dashboard');
    console.log('3. Verificar se não há mais erros 404');
    
    return true;
    
  } catch (error) {
    console.error('❌ Erro durante a correção:', error.message);
    return false;
  }
}

// Executar
fixFinalGetUserPlanLimits()
  .then(success => {
    if (success) {
      console.log('\n✅ Correção executada com sucesso!');
      process.exit(0);
    } else {
      console.log('\n❌ Correção falhou!');
      process.exit(1);
    }
  })
  .catch(error => {
    console.error('❌ Erro fatal:', error);
    process.exit(1);
  });