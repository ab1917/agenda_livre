#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🔧 Corrigindo problema de cache em produção...\n');

try {
  // 1. Verificar se estamos no diretório correto
  if (!fs.existsSync('package.json')) {
    console.error('❌ Erro: Execute este script no diretório raiz do projeto');
    process.exit(1);
  }

  // 2. Limpar cache do npm/yarn
  console.log('1️⃣ Limpando cache do npm...');
  try {
    execSync('npm cache clean --force', { stdio: 'inherit' });
  } catch (error) {
    console.log('⚠️ Aviso: Não foi possível limpar cache do npm');
  }

  // 3. Remover node_modules e reinstalar
  console.log('2️⃣ Removendo node_modules...');
  if (fs.existsSync('node_modules')) {
    execSync('rm -rf node_modules', { stdio: 'inherit' });
  }

  console.log('3️⃣ Reinstalando dependências...');
  execSync('npm install', { stdio: 'inherit' });

  // 4. Limpar dist anterior
  console.log('4️⃣ Limpando build anterior...');
  if (fs.existsSync('dist')) {
    execSync('rm -rf dist', { stdio: 'inherit' });
  }

  // 5. Gerar nova build
  console.log('5️⃣ Gerando nova build de produção...');
  execSync('npm run build', { stdio: 'inherit' });

  // 6. Verificar se a build foi criada
  if (!fs.existsSync('dist')) {
    console.error('❌ Erro: Build não foi gerada');
    process.exit(1);
  }

  // 7. Copiar para produção
  console.log('6️⃣ Copiando arquivos para produção...');
  const prodPath = '/www/wwwroot/agendalivre.ab7digital.com.br';
  
  // Backup da configuração atual
  const backupPath = `/tmp/nginx-backup-${Date.now()}`;
  if (fs.existsSync(prodPath)) {
    execSync(`cp -r ${prodPath} ${backupPath}`, { stdio: 'inherit' });
    console.log(`📦 Backup criado em: ${backupPath}`);
  }

  // Remover arquivos antigos (exceto certificados e logs)
  execSync(`find ${prodPath} -type f ! -path "*/proxy_cache_dir/*" -delete`, { stdio: 'inherit' });
  
  // Copiar nova build
  execSync(`cp -r dist/* ${prodPath}/`, { stdio: 'inherit' });
  
  // Ajustar permissões
  execSync(`chown -R www:www ${prodPath}`, { stdio: 'inherit' });
  execSync(`chmod -R 755 ${prodPath}`, { stdio: 'inherit' });

  // 8. Recarregar nginx
  console.log('7️⃣ Recarregando nginx...');
  execSync('nginx -t && nginx -s reload', { stdio: 'inherit' });

  // 9. Criar arquivo de cache-busting
  console.log('8️⃣ Criando arquivo de cache-busting...');
  const cacheBustContent = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta http-equiv="refresh" content="0; url=/">
    <title>Cache Cleared</title>
    <script>
        // Clear all caches
        if ('caches' in window) {
            caches.keys().then(names => {
                names.forEach(name => caches.delete(name));
            });
        }
        
        // Clear localStorage and sessionStorage
        localStorage.clear();
        sessionStorage.clear();
        
        // Redirect to home
        setTimeout(() => {
            window.location.href = '/';
        }, 1000);
    </script>
</head>
<body>
    <h1>Cache limpo! Redirecionando...</h1>
</body>
</html>
  `;
  
  fs.writeFileSync(path.join(prodPath, 'clear-cache.html'), cacheBustContent);

  console.log('\n✅ CORREÇÃO CONCLUÍDA COM SUCESSO!');
  console.log('═'.repeat(50));
  console.log('🌐 Site: https://agendalivre.ab7digital.com.br');
  console.log('🧹 Cache: https://agendalivre.ab7digital.com.br/clear-cache.html');
  console.log('📦 Backup: ' + backupPath);
  console.log('\n💡 Se ainda houver problemas de cache:');
  console.log('   1. Acesse /clear-cache.html');
  console.log('   2. Pressione Ctrl+F5 no navegador');
  console.log('   3. Abra o DevTools e marque "Disable cache"');

} catch (error) {
  console.error('❌ Erro durante a correção:', error.message);
  process.exit(1);
}