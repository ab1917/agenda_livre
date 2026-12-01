#!/usr/bin/env node

const fs = require('fs');

console.log('🔧 Corrigindo configuração final do nginx para produção...\n');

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
    
    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/xml+rss application/json;
    
    # Static assets with long-term caching (must come before / location)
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
    
    # Other static assets
    location ~* \\.(css|js|jpe?g|gif|png|webp|woff|eot|ttf|svg|ico|css\\.map|js\\.map)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        access_log off;
    }
    
    # SPA configuration - handle client-side routing
    location / {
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

try {
  // 1. Parar todos os processos Vite
  console.log('1️⃣ Parando processos Vite...');
  const { execSync } = require('child_process');
  
  try {
    execSync('pkill -f "vite --host"', { stdio: 'inherit' });
    execSync('pkill -f "npm exec vite"', { stdio: 'inherit' });
  } catch (error) {
    console.log('⚠️ Nenhum processo Vite encontrado para parar');
  }

  // 2. Escrever nova configuração
  console.log('2️⃣ Atualizando configuração do nginx...');
  const configPath = '/www/server/panel/vhost/nginx/agendalivre.ab7digital.com.br.conf';
  fs.writeFileSync(configPath, nginxConfig);

  // 3. Testar configuração
  console.log('3️⃣ Testando configuração do nginx...');
  execSync('nginx -t', { stdio: 'inherit' });

  // 4. Recarregar nginx
  console.log('4️⃣ Recarregando nginx...');
  execSync('nginx -s reload', { stdio: 'inherit' });

  // 5. Verificar se não há mais processos Vite
  console.log('5️⃣ Verificando processos Vite...');
  try {
    const result = execSync('ps aux | grep -i vite | grep -v grep', { encoding: 'utf8' });
    if (result.trim()) {
      console.log('⚠️ Ainda há processos Vite rodando:');
      console.log(result);
      console.log('Parando forcadamente...');
      execSync('pkill -9 -f vite', { stdio: 'inherit' });
    } else {
      console.log('✅ Nenhum processo Vite encontrado');
    }
  } catch (error) {
    console.log('✅ Nenhum processo Vite encontrado');
  }

  console.log('\n✅ CONFIGURAÇÃO CORRIGIDA COM SUCESSO!');
  console.log('═'.repeat(50));
  console.log('🌐 Site: https://agendalivre.ab7digital.com.br');
  console.log('📁 Servindo arquivos estáticos de: /www/wwwroot/agendalivre.ab7digital.com.br');
  console.log('🚫 Proxy para Vite dev server removido');
  console.log('✅ Nginx recarregado');

} catch (error) {
  console.error('❌ Erro:', error.message);
  process.exit(1);
}