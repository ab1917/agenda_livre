#!/usr/bin/env node

const fs = require('fs');
const { execSync } = require('child_process');

console.log('🧹 LIMPEZA ULTIMATE DE CACHE - Forçando atualização completa...\n');

try {
  // 1. Adicionar headers anti-cache no nginx
  console.log('1️⃣ Configurando headers anti-cache...');
  
  const nginxConfig = `# HTTP to HTTPS redirect
server {
    listen 80;
    listen [::]:80;
    server_name agendalivre.ab7digital.com.br;
    
    # SSL certificate verification
    location ^~ /.well-known {
        root /www/wwwroot/agendalivre.ab7digital.com.br;
        allow all;
    }
    
    # Redirect all other traffic to HTTPS
    location / {
        return 301 https://$host$request_uri;
    }
}

# HTTPS server
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name agendalivre.ab7digital.com.br;
    
    # Document root - React build directory
    root /www/wwwroot/agendalivre.ab7digital.com.br;
    index index.html;
    
    # SSL Configuration
    ssl_certificate /www/server/panel/vhost/cert/agendalivre.ab7digital.com.br/fullchain.pem;
    ssl_certificate_key /www/server/panel/vhost/cert/agendalivre.ab7digital.com.br/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers EECDH+CHACHA20:EECDH+CHACHA20-draft:EECDH+AES128:RSA+AES128:EECDH+AES256:RSA+AES256:EECDH+3DES:RSA+3DES:!MD5;
    ssl_prefer_server_ciphers on;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;
    
    # Security headers
    add_header Strict-Transport-Security "max-age=31536000" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    
    # ANTI-CACHE HEADERS - FORÇA ATUALIZAÇÃO
    add_header Cache-Control "no-cache, no-store, must-revalidate" always;
    add_header Pragma "no-cache" always;
    add_header Expires "0" always;
    
    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/xml+rss application/json;
    
    # Static assets with versioning (must come before / location)
    location /assets/ {
        try_files $uri =404;
        expires 1y;
        add_header Cache-Control "public, immutable";
        access_log off;
    }
    
    # Favicon and icons
    location = /favicon.ico {
        expires 1y;
        access_log off;
        log_not_found off;
    }
    
    location = /favicon.svg {
        expires 1y;
        access_log off;
        log_not_found off;
    }
    
    # Icons directory
    location /icons/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        access_log off;
    }
    
    # HTML files - NO CACHE
    location ~* \\.html$ {
        add_header Cache-Control "no-cache, no-store, must-revalidate" always;
        add_header Pragma "no-cache" always;
        add_header Expires "0" always;
        try_files $uri $uri/ /index.html;
    }
    
    # Other static assets
    location ~* \\.(css|js|jpe?g|gif|png|webp|woff|eot|ttf|svg|ico|css\\.map|js\\.map)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        access_log off;
    }
    
    # SPA configuration - handle client-side routing
    location / {
        add_header Cache-Control "no-cache, no-store, must-revalidate" always;
        add_header Pragma "no-cache" always;
        add_header Expires "0" always;
        try_files $uri $uri/ /index.html;
    }
    
    # Security: deny access to sensitive files
    location ~ /\\. {
        deny all;
        access_log off;
        log_not_found off;
    }
    
    location ~ \\.(env|git|svn|htaccess|htpasswd)$ {
        deny all;
        access_log off;
        log_not_found off;
    }
    
    # SSL certificate verification directory
    location ^~ /.well-known {
        root /www/wwwroot/agendalivre.ab7digital.com.br;
        allow all;
    }
    
    # Logs
    access_log /www/wwwlogs/agendalivre.ab7digital.com.br.log;
    error_log /www/wwwlogs/agendalivre.ab7digital.com.br.error.log;
}`;

  // 2. Aplicar configuração
  const configPath = '/www/server/panel/vhost/nginx/agendalivre.ab7digital.com.br.conf';
  fs.writeFileSync(configPath, nginxConfig);

  // 3. Modificar index.html para forçar atualização
  console.log('2️⃣ Modificando index.html para forçar atualização...');
  const indexPath = '/www/wwwroot/agendalivre.ab7digital.com.br/index.html';
  let indexContent = fs.readFileSync(indexPath, 'utf8');
  
  // Adicionar timestamp para forçar atualização
  const timestamp = Date.now();
  const cacheBreaker = `
  <!-- CACHE BREAKER: ${timestamp} -->
  <meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate">
  <meta http-equiv="Pragma" content="no-cache">
  <meta http-equiv="Expires" content="0">
  <script>
    // Force cache clear
    if ('caches' in window) {
      caches.keys().then(names => {
        names.forEach(name => caches.delete(name));
      });
    }
    localStorage.clear();
    sessionStorage.clear();
  </script>`;
  
  // Inserir antes do </head>
  indexContent = indexContent.replace('</head>', cacheBreaker + '\n  </head>');
  fs.writeFileSync(indexPath, indexContent);

  // 4. Criar arquivo de teste específico
  console.log('3️⃣ Criando arquivo de teste...');
  const testContent = `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Cache Test - ${timestamp}</title>
    <meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate">
    <meta http-equiv="Pragma" content="no-cache">
    <meta http-equiv="Expires" content="0">
</head>
<body>
    <h1>Cache Test - ${new Date().toISOString()}</h1>
    <p>Se você está vendo este timestamp, o cache foi limpo com sucesso!</p>
    <script>
        console.log('Cache test loaded at:', new Date().toISOString());
        // Clear all caches
        if ('caches' in window) {
            caches.keys().then(names => {
                names.forEach(name => caches.delete(name));
                console.log('Service worker caches cleared');
            });
        }
        localStorage.clear();
        sessionStorage.clear();
        console.log('Local storage cleared');
        
        // Redirect after 3 seconds
        setTimeout(() => {
            window.location.href = '/app';
        }, 3000);
    </script>
</body>
</html>`;
  
  fs.writeFileSync('/www/wwwroot/agendalivre.ab7digital.com.br/cache-test.html', testContent);

  // 5. Recarregar nginx
  console.log('4️⃣ Recarregando nginx...');
  execSync('nginx -t && nginx -s reload', { stdio: 'inherit' });

  // 6. Limpar cache do servidor
  console.log('5️⃣ Limpando cache do servidor...');
  try {
    execSync('sync && echo 3 > /proc/sys/vm/drop_caches', { stdio: 'inherit' });
  } catch (error) {
    console.log('⚠️ Não foi possível limpar cache do kernel (normal)');
  }

  console.log('\n✅ LIMPEZA ULTIMATE CONCLUÍDA!');
  console.log('═'.repeat(60));
  console.log('🧪 Teste: https://agendalivre.ab7digital.com.br/cache-test.html');
  console.log('🌐 App: https://agendalivre.ab7digital.com.br/app');
  console.log('');
  console.log('💡 INSTRUÇÕES PARA O USUÁRIO:');
  console.log('1. Acesse o link de teste primeiro');
  console.log('2. Aguarde 3 segundos para redirecionamento');
  console.log('3. Se ainda houver problemas:');
  console.log('   - Pressione Ctrl+Shift+R (hard refresh)');
  console.log('   - Abra DevTools > Application > Storage > Clear storage');
  console.log('   - Tente em aba anônima/privada');

} catch (error) {
  console.error('❌ Erro:', error.message);
  process.exit(1);
}