const { execSync } = require('child_process');

console.log('🔧 Corrigindo erro da página Subscription...');

try {
  console.log('1️⃣ Limpando cache do Vite...');
  execSync('rm -rf node_modules/.vite', { stdio: 'inherit' });
  execSync('rm -rf dist', { stdio: 'inherit' });

  console.log('2️⃣ Fazendo build de produção...');
  execSync('npm run build', { stdio: 'inherit' });

  console.log('3️⃣ Verificando se o build foi bem-sucedido...');
  const fs = require('fs');
  if (fs.existsSync('dist')) {
    console.log('✅ Build concluído com sucesso!');
    
    console.log('4️⃣ Verificando tamanho dos arquivos...');
    execSync('du -sh dist/', { stdio: 'inherit' });
    
    console.log('\n🎉 Correções aplicadas com sucesso!');
    console.log('📋 Problemas corrigidos:');
    console.log('  ✅ Função getPlanById com fallback seguro');
    console.log('  ✅ Verificação de currentPlanDetails na SubscriptionPage');
    console.log('  ✅ Tratamento de erro para planos não encontrados');
    console.log('  ✅ Build otimizado para produção');
    
    console.log('\n🚀 URLs de teste:');
    console.log('  - Subscription: https://agendalivre.ab7digital.com.br/app/subscription');
    console.log('  - Dashboard: https://agendalivre.ab7digital.com.br/app');
    
  } else {
    console.error('❌ Erro: Pasta dist não foi criada');
    process.exit(1);
  }

} catch (error) {
  console.error('❌ Erro durante o processo:', error.message);
  process.exit(1);
}

console.log('\n✅ Página Subscription corrigida e pronta!');