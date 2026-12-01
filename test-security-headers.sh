#!/bin/bash

# ========================================
# Script de Teste de Security Headers
# Domínio: voceagenda.app
# Data: 22/02/2026
# ========================================

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

DOMAIN="voceagenda.app"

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

check_header() {
    local header_name=$1
    local expected_pattern=$2
    
    local header_value=$(curl -s -I "https://${DOMAIN}" | grep -i "^${header_name}:" | cut -d' ' -f2-)
    
    if [ -n "$header_value" ]; then
        print_success "${header_name}: Presente"
        echo "   Valor: ${header_value}"
        return 0
    else
        print_error "${header_name}: Ausente"
        return 1
    fi
}

# ========================================
# Main
# ========================================

main() {
    print_header "Teste de Security Headers"
    echo ""
    print_info "Testando: https://${DOMAIN}"
    echo ""
    
    # Contador de headers presentes
    local total=0
    local present=0
    
    # Teste 1: Content-Security-Policy
    echo "1. Content-Security-Policy"
    if check_header "content-security-policy" ""; then
        ((present++))
    fi
    ((total++))
    echo ""
    
    # Teste 2: Permissions-Policy
    echo "2. Permissions-Policy"
    if check_header "permissions-policy" ""; then
        ((present++))
    fi
    ((total++))
    echo ""
    
    # Teste 3: Strict-Transport-Security
    echo "3. Strict-Transport-Security (HSTS)"
    if check_header "strict-transport-security" ""; then
        ((present++))
    fi
    ((total++))
    echo ""
    
    # Teste 4: X-Frame-Options
    echo "4. X-Frame-Options"
    if check_header "x-frame-options" ""; then
        ((present++))
    fi
    ((total++))
    echo ""
    
    # Teste 5: X-Content-Type-Options
    echo "5. X-Content-Type-Options"
    if check_header "x-content-type-options" ""; then
        ((present++))
    fi
    ((total++))
    echo ""
    
    # Teste 6: X-XSS-Protection
    echo "6. X-XSS-Protection"
    if check_header "x-xss-protection" ""; then
        ((present++))
    fi
    ((total++))
    echo ""
    
    # Teste 7: Referrer-Policy
    echo "7. Referrer-Policy"
    if check_header "referrer-policy" ""; then
        ((present++))
    fi
    ((total++))
    echo ""
    
    # Resumo
    print_header "Resumo"
    echo ""
    echo "Headers presentes: ${present}/${total}"
    
    if [ $present -eq $total ]; then
        print_success "Todos os headers estão configurados!"
        echo ""
        echo "Score esperado no Security Headers: A+"
    elif [ $present -ge 5 ]; then
        print_warning "Maioria dos headers configurados"
        echo ""
        echo "Score esperado no Security Headers: A ou B+"
    else
        print_error "Muitos headers faltando"
        echo ""
        echo "Score esperado no Security Headers: B ou inferior"
    fi
    
    echo ""
    print_header "Testes Online"
    echo ""
    echo "1. Security Headers:"
    echo "   https://securityheaders.com/?q=${DOMAIN}"
    echo ""
    echo "2. SSL Labs:"
    echo "   https://www.ssllabs.com/ssltest/analyze.html?d=${DOMAIN}"
    echo ""
    echo "3. Mozilla Observatory:"
    echo "   https://observatory.mozilla.org/analyze/${DOMAIN}"
    echo ""
    
    # Teste de conectividade
    print_header "Teste de Conectividade"
    echo ""
    
    print_info "Testando HTTPS..."
    if curl -s -o /dev/null -w "%{http_code}" "https://${DOMAIN}" | grep -q "200"; then
        print_success "HTTPS funcionando (200 OK)"
    else
        print_error "HTTPS não está retornando 200 OK"
    fi
    echo ""
    
    print_info "Testando redirect HTTP → HTTPS..."
    local redirect=$(curl -s -o /dev/null -w "%{http_code}" "http://${DOMAIN}")
    if [ "$redirect" = "301" ] || [ "$redirect" = "302" ]; then
        print_success "Redirect HTTP → HTTPS funcionando (${redirect})"
    else
        print_warning "Redirect HTTP → HTTPS retornou: ${redirect}"
    fi
    echo ""
    
    print_info "Testando redirect www → non-www..."
    local www_redirect=$(curl -s -o /dev/null -w "%{http_code}" "https://www.${DOMAIN}")
    if [ "$www_redirect" = "301" ] || [ "$www_redirect" = "302" ]; then
        print_success "Redirect www → non-www funcionando (${www_redirect})"
    else
        print_warning "Redirect www → non-www retornou: ${www_redirect}"
    fi
    echo ""
    
    print_info "Verificando Cloudflare..."
    if curl -s -I "https://${DOMAIN}" | grep -q "cf-ray"; then
        print_success "Cloudflare proxy ativo"
    else
        print_warning "Cloudflare proxy pode não estar ativo"
    fi
    echo ""
}

# Executar
main
