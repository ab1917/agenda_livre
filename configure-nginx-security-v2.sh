#!/bin/bash

# ========================================
# Script de Configuração de Security Headers no Nginx v2
# Detecta estrutura do Nginx automaticamente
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

detect_nginx_structure() {
    print_info "Detectando estrutura do Nginx..."
    
    # Verificar estrutura sites-available/sites-enabled
    if [ -d "/etc/nginx/sites-available" ] && [ -d "/etc/nginx/sites-enabled" ]; then
        NGINX_CONF_DIR="/etc/nginx/sites-available"
        NGINX_ENABLED_DIR="/etc/nginx/sites-enabled"
        USE_SYMLINK=true
        print_success "Estrutura: sites-available/sites-enabled"
    # Verificar estrutura conf.d
    elif [ -d "/etc/nginx/conf.d" ]; then
        NGINX_CONF_DIR="/etc/nginx/conf.d"
        NGINX_ENABLED_DIR="/etc/nginx/conf.d"
        USE_SYMLINK=false
        print_success "Estrutura: conf.d"
    else
        print_error "Estrutura do Nginx não reconhecida"
        print_info "Criando estrutura sites-available/sites-enabled..."
        mkdir -p /etc/nginx/sites-available
        mkdir -p /etc/nginx/sites-enabled
        NGINX_CONF_DIR="/etc/nginx/sites-available"
        NGINX_ENABLED_DIR="/etc/nginx/sites-enabled"
        USE_SYMLINK=true
        
        # Adicionar include no nginx.conf se não existir
        if ! grep -q "sites-enabled" /etc/nginx/nginx.conf; then
            sed -i '/http {/a \    include /etc/nginx/sites-enabled/*;' /etc/nginx/nginx.conf
            print_success "Include adicionado ao nginx.conf"
        fi
    fi
    
    NGINX_CONF_FILE="${NGINX_CONF_DIR}/${DOMAIN}.conf"
    print_info "Arquivo de configuração: ${NGINX_CONF_FILE}"
}

find_existing_config() {
    print_info "Procurando configuração existente..."
    
    # Procurar em sites-available
    if [ -f "/etc/nginx/sites-available/${DOMAIN}" ]; then
        EXISTING_CONFIG="/etc/nginx/sites-available/${DOMAIN}"
        print_success "Encontrado: ${EXISTING_CONFIG}"
        return 0
    fi
    
    # Procurar em sites-available com .conf
    if [ -f "/etc/nginx/sites-available/${DOMAIN}.conf" ]; then
        EXISTING_CONFIG="/etc/nginx/sites-available/${DOMAIN}.conf"
        print_success "Encontrado: ${EXISTING_CONFIG}"
        return 0
    fi
    
    # Procurar em conf.d
    if [ -f "/etc/nginx/conf.d/${DOMAIN}.conf" ]; then
        EXISTING_CONFIG="/etc/nginx/conf.d/${DOMAIN}.conf"
        print_success "Encontrado: ${EXISTING_CONFIG}"
        return 0
    fi
    
    # Procurar em conf.d sem domínio específico
    if [ -f "/etc/nginx/conf.d/default.conf" ]; then
        EXISTING_CONFIG="/etc/nginx/conf.d/default.conf"
        print_warning "Encontrado: ${EXISTING_CONFIG} (default)"
        return 0
    fi
    
    # Procurar qualquer arquivo que mencione o domínio
    local found=$(grep -r "server_name.*${DOMAIN}" /etc/nginx/ 2>/dev/null | head -1 | cut -d: -f1)
    if [ -n "$found" ]; then
        EXISTING_CONFIG="$found"
        print_success "Encontrado: ${EXISTING_CONFIG}"
        return 0
    fi
    
    print_warning "Nenhuma configuração existente encontrada"
    return 1
}

create_backup_dir() {
    if [ ! -d "$BACKUP_DIR" ]; then
        mkdir -p "$BACKUP_DIR"
        print_success "Diretório de backup criado: $BACKUP_DIR"
    fi
}

backup_existing_config() {
    if [ -n "$EXISTING_CONFIG" ] && [ -f "$EXISTING_CONFIG" ]; then
        cp "$EXISTING_CONFIG" "${BACKUP_DIR}/$(basename $EXISTING_CONFIG).backup.${TIMESTAMP}"
        print_success "Backup criado: ${BACKUP_DIR}/$(basename $EXISTING_CONFIG).backup.${TIMESTAMP}"
    fi
}

add_security_headers() {
    local config_file="$1"
    
    print_info "Adicionando security headers em: ${config_file}"
    
    # Verificar se já tem security headers
    if grep -q "Content-Security-Policy" "$config_file"; then
        print_warning "Security headers já existem, atualizando..."
        # Remover headers antigos
        sed -i '/add_header Content-Security-Policy/d' "$config_file"
        sed -i '/add_header Permissions-Policy/d' "$config_file"
        sed -i '/add_header Strict-Transport-Security/d' "$config_file"
        sed -i '/add_header X-Frame-Options/d' "$config_file"
        sed -i '/add_header X-Content-Type-Options/d' "$config_file"
        sed -i '/add_header X-XSS-Protection/d' "$config_file"
        sed -i '/add_header Referrer-Policy/d' "$config_file"
    fi
    
    # Encontrar o bloco server principal (porta 443)
    local line_num=$(grep -n "listen.*443" "$config_file" | head -1 | cut -d: -f1)
    
    if [ -z "$line_num" ]; then
        print_error "Não foi possível encontrar bloco server na porta 443"
        return 1
    fi
    
    # Adicionar headers após a linha do listen 443
    local insert_line=$((line_num + 1))
    
    # Criar arquivo temporário com os headers
    cat > /tmp/security_headers.txt << 'HEADERS'
    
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
HEADERS
    
    # Inserir headers no arquivo
    sed -i "${insert_line}r /tmp/security_headers.txt" "$config_file"
    rm /tmp/security_headers.txt
    
    print_success "Security headers adicionados"
}

create_symlink() {
    if [ "$USE_SYMLINK" = true ]; then
        local symlink="${NGINX_ENABLED_DIR}/$(basename $NGINX_CONF_FILE)"
        if [ -L "$symlink" ]; then
            print_warning "Symlink já existe"
        else
            ln -s "$NGINX_CONF_FILE" "$symlink"
            print_success "Symlink criado: $symlink"
        fi
    fi
}

test_nginx_config() {
    print_info "Testando configuração do Nginx..."
    if nginx -t 2>&1; then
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
    if [ -n "$EXISTING_CONFIG" ]; then
        echo "Se algo não funcionar, restaure o backup:"
        echo "  sudo cp ${BACKUP_DIR}/$(basename $EXISTING_CONFIG).backup.${TIMESTAMP} ${EXISTING_CONFIG}"
        echo "  sudo nginx -t"
        echo "  sudo systemctl reload nginx"
    fi
    echo ""
}

# ========================================
# Main
# ========================================

main() {
    print_header "Configuração de Security Headers - Nginx v2"
    echo ""
    
    # Verificações
    check_root
    check_nginx
    
    # Detectar estrutura
    detect_nginx_structure
    
    # Procurar configuração existente
    find_existing_config
    
    if [ -z "$EXISTING_CONFIG" ]; then
        print_error "Não foi possível encontrar configuração do Nginx para ${DOMAIN}"
        print_info "Por favor, configure o Nginx manualmente primeiro"
        exit 1
    fi
    
    # Backup
    create_backup_dir
    backup_existing_config
    
    # Adicionar headers
    add_security_headers "$EXISTING_CONFIG"
    
    # Criar symlink se necessário
    create_symlink
    
    # Teste
    if ! test_nginx_config; then
        print_error "Configuração inválida. Restaurando backup..."
        if [ -n "$EXISTING_CONFIG" ]; then
            cp "${BACKUP_DIR}/$(basename $EXISTING_CONFIG).backup.${TIMESTAMP}" "$EXISTING_CONFIG"
            print_success "Backup restaurado"
        fi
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
