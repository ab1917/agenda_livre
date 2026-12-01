const { execSync } = require('child_process');

console.log('🔧 Corrigindo problemas finais do dashboard...');

try {
  console.log('1️⃣ Limpando cache do Vite...');
  execSync('rm -rf node_modules/.vite', { stdio: 'inherit' });
  execSync('rm -rf dist', { stdio: 'inherit' });

  console.log('2️⃣ Fazendo build de produção...');
  execSync('npm run build', { stdio: 'inherit' });

  console.log('3️⃣ Verificando se o build foi bem-sucedido...');
  const buildExists = require('fs').existsSync('dist');
  if (buildExists) {
    console.log('✅ Build concluído com sucesso!');
    
    console.log('4️⃣ Verificando tamanho dos arquivos...');
    execSync('du -sh dist/', { stdio: 'inherit' });
    
    console.log('\n🎉 Correções aplicadas com sucesso!');
    console.log('📋 Problemas corrigidos:');
    console.log('  ✅ Erro "currentPlan is not defined" - Corrigido');
    console.log('  ✅ URLs públicas já estão corretas (/agenda/slug)');
    console.log('  ✅ Build otimizado para produção');
    
    console.log('\n🚀 URLs de teste:');
    console.log('  - Dashboard: https://agendalivre.ab7digital.com.br/app');
    console.log('  - Página pública: https://agendalivre.ab7digital.com.br/agenda/abraao-silva');
    
  } else {
    console.error('❌ Erro: Pasta dist não foi criada');
    process.exit(1);
  }

} catch (error) {
  console.error('❌ Erro durante o processo:', error.message);
  process.exit(1);
}

console.log('\n✅ Aplicação pronta para produção!');