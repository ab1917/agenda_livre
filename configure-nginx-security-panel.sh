#!/bin/bash

# ========================================
# Script de Configuração de Security Headers no Nginx
# Para servidores com BT-Panel/aaPanel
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
PANEL_VHOST_DIR="/www/server/panel/vhost/nginx"
BACKUP_DIR="/www/server/panel/vhost/nginx/backups"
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

find_config_file() {
    print_info "Procurando arquivo de configuração..."
    
    # Procurar por voceagenda.app.conf
    if [ -f "${PANEL_VHOST_DIR}/${DOMAIN}.conf" ]; then
        CONFIG_FILE="${PANEL_VHOST_DIR}/${DOMAIN}.conf"
        print_success "Encontrado: ${CONFIG_FILE}"
        return 0
    fi
    
    # Procurar por voceagenda.app (sem .conf)
    if [ -f "${PANEL_VHOST_DIR}/${DOMAIN}" ]; then
        CONFIG_FILE="${PANEL_VHOST_DIR}/${DOMAIN}"
        print_success "Encontrado: ${CONFIG_FILE}"
        return 0
    fi
    
    # Procurar qualquer arquivo que mencione o domínio
    local found=$(grep -l "server_name.*${DOMAIN}" ${PANEL_VHOST_DIR}/* 2>/dev/null | head -1)
    if [ -n "$found" ]; then
        CONFIG_FILE="$found"
        print_success "Encontrado: ${CONFIG_FILE}"
        return 0
    fi
    
    # Listar arquivos disponíveis
    print_warning "Arquivos disponíveis em ${PANEL_VHOST_DIR}:"
    ls -la ${PANEL_VHOST_DIR}/ 2>/dev/null || true
    
    print_error "Não foi possível encontrar configuração para ${DOMAIN}"
    return 1
}

create_backup_dir() {
    if [ ! -d "$BACKUP_DIR" ]; then
        mkdir -p "$BACKUP_DIR"
        print_success "Diretório de backup criado: $BACKUP_DIR"
    fi
}

backup_config() {
    if [ -f "$CONFIG_FILE" ]; then
        cp "$CONFIG_FILE" "${BACKUP_DIR}/$(basename $CONFIG_FILE).backup.${TIMESTAMP}"
        print_success "Backup criado: ${BACKUP_DIR}/$(basename $CONFIG_FILE).backup.${TIMESTAMP}"
    fi
}

add_security_headers() {
    print_info "Adicionando security headers..."
    
    # Verificar se já tem security headers
    if grep -q "Content-Security-Policy" "$CONFIG_FILE"; then
        print_warning "Security headers já existem, atualizando..."
        # Remover headers antigos
        sed -i '/add_header Content-Security-Policy/d' "$CONFIG_FILE"
        sed -i '/add_header Permissions-Policy/d' "$CONFIG_FILE"
        sed -i '/add_header Strict-Transport-Security/d' "$CONFIG_FILE"
        sed -i '/add_header X-Frame-Options/d' "$CONFIG_FILE"
        sed -i '/add_header X-Content-Type-Options/d' "$CONFIG_FILE"
        sed -i '/add_header X-XSS-Protection/d' "$CONFIG_FILE"
        sed -i '/add_header Referrer-Policy/d' "$CONFIG_FILE"
    fi
    
    # Encontrar o bloco server principal (porta 443)
    local line_num=$(grep -n "listen.*443" "$CONFIG_FILE" | head -1 | cut -d: -f1)
    
    if [ -z "$line_num" ]; then
        print_error "Não foi possível encontrar bloco server na porta 443"
        print_info "Conteúdo do arquivo:"
        head -20 "$CONFIG_FILE"
        return 1
    fi
    
    print_info "Inserindo headers após linha ${line_num}..."
    
    # Adicionar headers após a linha do listen 443
    local insert_line=$((line_num + 1))
    
    # Criar arquivo temporário com os headers
    cat > /tmp/security_headers.txt << 'HEADERS'
    
    # Security Headers
    add_header Content-Security-Policy "default-src 'self'; connect-src 'self' https://api.supabase.co https://*.supabase.co https://*.stripe.com https://checkout.stripe.com https://js.stripe.com https://hooks.stripe.com https://api.mercadopago.com https://*.mercadopago.com wss://localhost:* ws://localhost:* wss://voceagenda.app:* ws://voceagenda.app:*; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.stripe.com https://js.stripe.com https://*.js.stripe.com https://checkout.stripe.com; script-src-elem 'self' 'unsafe-inline' 'unsafe-eval' https://*.stripe.com https://js.stripe.com https://*.js.stripe.com https://checkout.stripe.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: https://* https://*.stripe.com; frame-src 'self' https://*.stripe.com https://checkout.stripe.com https://hooks.stripe.com; worker-src 'self' blob: https://m.stripe.network;" always;
    add_header Permissions-Policy "geolocation=(), microphone=(), camera=(), payment=(self)" always;
    add_header Strict-Transport-Security "max-age=15552000; includeSubDomains; preload" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
HEADERS
    
    # Inserir headers no arquivo
    sed -i "${insert_line}r /tmp/security_headers.txt" "$CONFIG_FILE"
    rm /tmp/security_headers.txt
    
    print_success "Security headers adicionados"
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
    if systemctl reload nginx 2>/dev/null || service nginx reload 2>/dev/null; then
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
    curl -I https://voceagenda.app 2>/dev/null | grep -i "content-security-policy\|permissions-policy\|strict-transport-security\|x-frame-options\|x-content-type-options\|referrer-policy" || print_warning "Nenhum header encontrado (pode precisar de alguns segundos)"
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
    echo "  sudo cp ${BACKUP_DIR}/$(basename $CONFIG_FILE).backup.${TIMESTAMP} ${CONFIG_FILE}"
    echo "  sudo nginx -t"
    echo "  sudo systemctl reload nginx"
    echo ""
}

# ========================================
# Main
# ========================================

main() {
    print_header "Configuração de Security Headers - BT-Panel/aaPanel"
    echo ""
    
    # Verificações
    check_root
    check_nginx
    
    # Encontrar arquivo de configuração
    if ! find_config_file; then
        exit 1
    fi
    
    # Backup
    create_backup_dir
    backup_config
    
    # Adicionar headers
    if ! add_security_headers; then
        print_error "Falha ao adicionar headers. Restaurando backup..."
        cp "${BACKUP_DIR}/$(basename $CONFIG_FILE).backup.${TIMESTAMP}" "$CONFIG_FILE"
        exit 1
    fi
    
    # Teste
    if ! test_nginx_config; then
        print_error "Configuração inválida. Restaurando backup..."
        cp "${BACKUP_DIR}/$(basename $CONFIG_FILE).backup.${TIMESTAMP}" "$CONFIG_FILE"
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
