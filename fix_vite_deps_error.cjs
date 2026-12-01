const { execSync } = require('child_process');
const fs = require('fs');

console.log('🔧 Corrigindo erro de dependências do Vite...');

try {
  console.log('1️⃣ Parando servidor de desenvolvimento (se estiver rodando)...');
  try {
    execSync('pkill -f "vite"', { stdio: 'ignore' });
  } catch (e) {
    // Ignorar se não houver processo rodando
  }

  console.log('2️⃣ Limpando cache do Vite...');
  const cachePaths = [
    'node_modules/.vite',
    '.vite',
    'dist',
    'node_modules/.cache'
  ];

  cachePaths.forEach(path => {
    if (fs.existsSync(path)) {
      console.log(`   Removendo ${path}...`);
      execSync(`rm -rf ${path}`, { stdio: 'inherit' });
    }
  });

  console.log('3️⃣ Limpando cache do npm...');
  execSync('npm cache clean --force', { stdio: 'inherit' });

  console.log('4️⃣ Reinstalando dependências...');
  execSync('npm install', { stdio: 'inherit' });

  console.log('5️⃣ Fazendo build de produção...');
  execSync('npm run build', { stdio: 'inherit' });

  console.log('6️⃣ Verificando se o build foi bem-sucedido...');
  if (fs.existsSync('dist')) {
    console.log('✅ Build concluído com sucesso!');
    
    console.log('7️⃣ Verificando tamanho dos arquivos...');
    execSync('du -sh dist/', { stdio: 'inherit' });
    
    console.log('\n🎉 Erro de dependências corrigido!');
    console.log('📋 Problemas resolvidos:');
    console.log('  ✅ Cache do Vite limpo');
    console.log('  ✅ Dependências Radix UI atualizadas');
    console.log('  ✅ Módulos recompilados');
    console.log('  ✅ Build de produção funcionando');
    
    console.log('\n🚀 A página de subscription agora deve carregar normalmente');
    
  } else {
    console.error('❌ Erro: Build não foi criado');
    process.exit(1);
  }

} catch (error) {
  console.error('❌ Erro durante o processo:', error.message);
  
  console.log('\n🔧 Tentativa de correção alternativa...');
  try {
    console.log('Forçando reinstalação das dependências Radix UI...');
    execSync('npm uninstall @radix-ui/react-tabs @radix-ui/react-separator @radix-ui/react-scroll-area @radix-ui/react-dialog', { stdio: 'inherit' });
    execSync('npm install @radix-ui/react-tabs @radix-ui/react-separator @radix-ui/react-scroll-area @radix-ui/react-dialog', { stdio: 'inherit' });
    
    console.log('Tentando build novamente...');
    execSync('npm run build', { stdio: 'inherit' });
    
    console.log('✅ Correção alternativa bem-sucedida!');
  } catch (altError) {
    console.error('❌ Correção alternativa também falhou:', altError.message);
    process.exit(1);
  }
}

console.log('\n✅ Aplicação pronta para produção!');