#!/bin/bash

# ========================================
# Script de Configuração de Security Headers no Nginx
# Domínio: voceagenda.app
# Data: 22/02/2026
# ========================================

set -e  # Exit on error

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Variáveis
DOMAIN="voceagenda.app"
NGINX_AVAILABLE="/etc/nginx/sites-available/${DOMAIN}"
NGINX_ENABLED="/etc/nginx/sites-enabled/${DOMAIN}"
BACKUP_DIR="/etc/nginx/backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

# ========================================
# Funções
# ========================================

print_header() {
    echo -e "${BLUE}========================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}========================================${NC}"
}

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

check_root() {
    if [ "$EUID" -ne 0 ]; then 
        print_error "Este script precisa ser executado como root (sudo)"
        exit 1
    fi
}

check_nginx() {
    if ! command -v nginx &> /dev/null; then
        print_error "Nginx não está instalado"
        exit 1
    fi
    print_success "Nginx encontrado"
}

create_backup_dir() {
    if [ ! -d "$BACKUP_DIR" ]; then
        mkdir -p "$BACKUP_DIR"
        print_success "Diretório de backup criado: $BACKUP_DIR"
    fi
}

backup_current_config() {
    if [ -f "$NGINX_AVAILABLE" ]; then
        cp "$NGINX_AVAILABLE" "${BACKUP_DIR}/${DOMAIN}.backup.${TIMESTAMP}"
        print_success "Backup criado: ${BACKUP_DIR}/${DOMAIN}.backup.${TIMESTAMP}"
    else
        print_warning "Arquivo de configuração não existe ainda"
    fi
}

create_nginx_config() {
    print_info "Criando configuração do Nginx..."
    
    cat > "$NGINX_AVAILABLE" << 'EOF'
# Redirect HTTP to HTTPS
server {
    listen 80;
    listen [::]:80;
    server_name voceagenda.app www.voceagenda.app;
    return 301 https://voceagenda.app$request_uri;
}

# Redirect www to non-www
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name www.voceagenda.app;
    
    ssl_certificate /etc/letsencrypt/live/voceagenda.app/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/voceagenda.app/privkey.pem;
    
    return 301 https://voceagenda.app$request_uri;
}

# Main server block
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name voceagenda.app;
    
    # SSL Configuration
    ssl_certificate /etc/letsencrypt/live/voceagenda.app/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/voceagenda.app/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;
    
    # ========================================
    # SECURITY HEADERS
    # ========================================
    
    # Content Security Policy
    add_header Content-Security-Policy "default-src 'self'; connect-src 'self' https://api.supabase.co https://*.supabase.co https://*.stripe.com https://checkout.stripe.com https://js.stripe.com https://hooks.stripe.com https://api.mercadopago.com https://*.mercadopago.com wss://localhost:* ws://localhost:* wss://voceagenda.app:* ws://voceagenda.app:*; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.stripe.com https://js.stripe.com https://*.js.stripe.com https://checkout.stripe.com; script-src-elem 'self' 'unsafe-inline' 'unsafe-eval' https://*.stripe.com https://js.stripe.com https://*.js.stripe.com https://checkout.stripe.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: https://* https://*.stripe.com; frame-src 'self' https://*.stripe.com https://checkout.stripe.com https://hooks.stripe.com; worker-src 'self' blob: https://m.stripe.network;" always;
    
    # Permissions Policy
    add_header Permissions-Policy "geolocation=(), microphone=(), camera=(), payment=(self)" always;
    
    # HTTP Strict Transport Security (HSTS)
    add_header Strict-Transport-Security "max-age=15552000; includeSubDomains; preload" always;
    
    # X-Frame-Options
    add_header X-Frame-Options "SAMEORIGIN" always;
    
    # X-Content-Type-Options
    add_header X-Content-Type-Options "nosniff" always;
    
    # X-XSS-Protection
    add_header X-XSS-Protection "1; mode=block" always;
    
    # Referrer Policy
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    
    # ========================================
    # CLOUDFLARE REAL IP
    # ========================================
    
    set_real_ip_from 173.245.48.0/20;
    set_real_ip_from 103.21.244.0/22;
    set_real_ip_from 103.22.200.0/22;
    set_real_ip_from 103.31.4.0/22;
    set_real_ip_from 141.101.64.0/18;
    set_real_ip_from 108.162.192.0/18;
    set_real_ip_from 190.93.240.0/20;
    set_real_ip_from 188.114.96.0/20;
    set_real_ip_from 197.234.240.0/22;
    set_real_ip_from 198.41.128.0/17;
    set_real_ip_from 162.158.0.0/15;
    set_real_ip_from 104.16.0.0/13;
    set_real_ip_from 104.24.0.0/14;
    set_real_ip_from 172.64.0.0/13;
    set_real_ip_from 131.0.72.0/22;
    set_real_ip_from 2400:cb00::/32;
    set_real_ip_from 2606:4700::/32;
    set_real_ip_from 2803:f800::/32;
    set_real_ip_from 2405:b500::/32;
    set_real_ip_from 2405:8100::/32;
    set_real_ip_from 2a06:98c0::/29;
    set_real_ip_from 2c0f:f248::/32;
    real_ip_header CF-Connecting-IP;
    
    # ========================================
    # ROOT DIRECTORY
    # ========================================
    
    root /var/www/voceagenda.app/dist;
    index index.html;
    
    # ========================================
    # GZIP COMPRESSION
    # ========================================
    
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/json application/javascript;
    
    # ========================================
    # SPA ROUTING
    # ========================================
    
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    # ========================================
    # CACHE STATIC ASSETS
    # ========================================
    
    location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
    
    # ========================================
    # SECURITY: BLOCK SENSITIVE FILES
    # ========================================
    
    location ~ /\. {
        deny all;
    }
    
    location ~ \.(env|git|gitignore|md)$ {
        deny all;
    }
}
EOF

    print_success "Configuração criada: $NGINX_AVAILABLE"
}

create_symlink() {
    if [ -L "$NGINX_ENABLED" ]; then
        print_warning "Symlink já existe"
    else
        ln -s "$NGINX_AVAILABLE" "$NGINX_ENABLED"
        print_success "Symlink criado: $NGINX_ENABLED"
    fi
}

test_nginx_config() {
    print_info "Testando configuração do Nginx..."
    if nginx -t; then
        print_success "Configuração válida"
        return 0
    else
        print_error "Configuração inválida"
        return 1
    fi
}

reload_nginx() {
    print_info "Recarregando Nginx..."
    if systemctl reload nginx; then
        print_success "Nginx recarregado com sucesso"
    else
        print_error "Erro ao recarregar Nginx"
        exit 1
    fi
}

verify_headers() {
    print_info "Verificando headers..."
    sleep 2
    
    echo ""
    print_header "Headers Retornados"
    curl -I https://voceagenda.app 2>/dev/null | grep -i "content-security-policy\|permissions-policy\|strict-transport-security\|x-frame-options\|x-content-type-options\|referrer-policy" || true
    echo ""
}

print_next_steps() {
    echo ""
    print_header "Próximos Passos"
    echo ""
    echo "1. Teste o site no navegador: https://voceagenda.app"
    echo "2. Verifique Security Headers: https://securityheaders.com/?q=voceagenda.app"
    echo "3. Verifique SSL Labs: https://www.ssllabs.com/ssltest/analyze.html?d=voceagenda.app"
    echo ""
    echo "Se algo não funcionar, restaure o backup:"
    echo "  sudo cp ${BACKUP_DIR}/${DOMAIN}.backup.${TIMESTAMP} ${NGINX_AVAILABLE}"
    echo "  sudo nginx -t"
    echo "  sudo systemctl reload nginx"
    echo ""
}

# ========================================
# Main
# ========================================

main() {
    print_header "Configuração de Security Headers - Nginx"
    echo ""
    
    # Verificações
    check_root
    check_nginx
    
    # Backup
    create_backup_dir
    backup_current_config
    
    # Configuração
    create_nginx_config
    create_symlink
    
    # Teste
    if ! test_nginx_config; then
        print_error "Configuração inválida. Abortando."
        exit 1
    fi
    
    # Reload
    reload_nginx
    
    # Verificação
    verify_headers
    
    # Próximos passos
    print_next_steps
    
    print_success "Configuração concluída com sucesso!"
}

# Executar
main
