const { execSync } = require('child_process');

console.log('🔧 Corrigindo problemas de hooks e fazendo rebuild...');

try {
  console.log('1️⃣ Limpando cache...');
  execSync('rm -rf node_modules/.vite', { stdio: 'inherit' });
  execSync('rm -rf dist', { stdio: 'inherit' });

  console.log('2️⃣ Fazendo build de produção...');
  execSync('npm run build', { stdio: 'inherit' });

  console.log('✅ Build concluído com sucesso!');
  console.log('📊 Verificando tamanho dos arquivos...');
  execSync('du -sh dist/', { stdio: 'inherit' });

  console.log('\n🎉 Correções aplicadas e build finalizado!');
  console.log('🚀 A aplicação está pronta para deploy.');

} catch (error) {
  console.error('❌ Erro durante o processo:', error.message);
  process.exit(1);
}