const fs = require('fs');

console.log('🔧 Corrigindo configuração do nginx para servir arquivos estáticos...');

const configPath = '/www/server/panel/vhost/nginx/agendalivre.ab7digital.com.br.conf';

// Nova configuração para servir arquivos estáticos
const newConfig = `proxy_cache_path /www/wwwroot/agendalivre.ab7digital.com.br/proxy_cache_dir levels=1:2 keys_zone=agendalivre_ab7digital_com_br_cache:20m inactive=1d max_size=5g;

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

server {
    listen 443 ssl;
    listen [::]:443 ssl;
    server_name agendalivre.ab7digital.com.br;
    index index.php index.html index.htm default.php default.htm default.html;
    root /www/wwwroot/agendalivre.ab7digital.com.br;
    
    # CERT-APPLY-CHECK--START
    include /www/server/panel/vhost/nginx/well-known/agendalivre.ab7digital.com.br.conf;
    # CERT-APPLY-CHECK--END
    
    # SSL-START SSL related configuration
    ssl_certificate    /www/server/panel/vhost/cert/agendalivre.ab7digital.com.br/fullchain.pem;
    ssl_certificate_key    /www/server/panel/vhost/cert/agendalivre.ab7digital.com.br/privkey.pem;
    ssl_protocols TLSv1.1 TLSv1.2 TLSv1.3;
    ssl_ciphers EECDH+CHACHA20:EECDH+CHACHA20-draft:EECDH+AES128:RSA+AES128:EECDH+AES256:RSA+AES256:EECDH+3DES:RSA+3DES:!MD5;
    ssl_prefer_server_ciphers on;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;
    add_header Strict-Transport-Security "max-age=31536000";
    error_page 497  https://$host$request_uri;
    # SSL-END
    
    # SECURITY-START Hotlink protection configuration
    location ~ .*\\.(jpg|jpeg|gif|png|js|css)$ {
        expires 30d;
        access_log /dev/null;
        valid_referers none blocked agendalivre.ab7digital.com.br;
        if ($invalid_referer) {
            return 404;
        }
    }
    # SECURITY-END
    
    # GZIP START
    gzip on;
    gzip_min_length 10k;
    gzip_buffers 4 16k;
    gzip_http_version 1.1;
    gzip_comp_level 6;
    gzip_types text/plain application/javascript application/x-javascript text/javascript text/css application/xml application/json image/jpeg image/gif image/png font/ttf font/otf image/svg+xml application/xml+rss text/x-js;
    gzip_vary on;
    gzip_proxied expired no-cache no-store private auth;
    gzip_disable "MSIE [1-6]\\.";
    # GZIP END
    
    # GLOBAL-CACHE START - Static assets with long-term caching
    location ~ .*\\.(css|js|jpe?g|gif|png|webp|woff|eot|ttf|svg|ico|css\\.map|js\\.map)$ {
        expires 2h;
        error_log /dev/null;
        access_log /dev/null;
    }
    # GLOBAL-CACHE END
    
    # SPA ROUTING - Handle client-side routing for React app
    location / {
        try_files $uri $uri/ /index.html;
        
        # Security headers
        add_header X-Frame-Options "SAMEORIGIN" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header Referrer-Policy "strict-origin-when-cross-origin" always;
        
        # Cache control for HTML files
        location ~* \\.html$ {
            expires -1;
            add_header Cache-Control "no-cache, no-store, must-revalidate";
            add_header Pragma "no-cache";
        }
    }
    
    # Prohibited access to files or directories
    location ~ ^/(\.user.ini|\\.htaccess|\\.git|\\.env|\\.svn|\\.project|LICENSE|README.md) {
        return 404;
    }
    
    # One click application for SSL certificate verification directory
    location /.well-known {
        allow all;
        root /www/wwwroot/agendalivre.ab7digital.com.br;
    }
    
    # Prohibit placing sensitive files in the certificate verification directory
    if ( $uri ~ "^/\\.well-known/.*\\.(php|jsp|py|js|css|lua|ts|go|zip|tar\\.gz|rar|7z|sql|bak)$" ) {
        return 403;
    }
    
    # LOG START
    access_log  /www/wwwlogs/agendalivre.ab7digital.com.br.log;
    error_log  /www/wwwlogs/agendalivre.ab7digital.com.br.error.log;
    # LOG END
}`;

try {
    // Backup da configuração atual
    const currentConfig = fs.readFileSync(configPath, 'utf8');
    fs.writeFileSync(configPath + '.backup', currentConfig);
    console.log('✅ Backup da configuração atual criado');
    
    // Escrever nova configuração
    fs.writeFileSync(configPath, newConfig);
    console.log('✅ Nova configuração escrita');
    
    console.log('🎯 Configuração atualizada para servir arquivos estáticos!');
    console.log('📁 Root: /www/wwwroot/agendalivre.ab7digital.com.br');
    console.log('🔄 Execute: nginx -s reload');
    
} catch (error) {
    console.error('❌ Erro ao atualizar configuração:', error.message);
}