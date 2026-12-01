#!/bin/bash

#############################################
# Script de Testes de Integração
# 
# Testa integrações após aplicar mudanças de security headers
#
# Usage: ./test-integrations.sh [URL]
# Example: ./test-integrations.sh https://voceagenda.app
#############################################

set -uo pipefail

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# URL alvo
TARGET_URL="${1:-https://voceagenda.app}"

# Contadores
PASSED=0
FAILED=0
WARNINGS=0

#############################################
# Funções auxiliares
#############################################

print_banner() {
    echo -e "${CYAN}========================================${NC}"
    echo -e "${CYAN}Testes de Integração${NC}"
    echo -e "${CYAN}========================================${NC}"
    echo -e "URL: ${TARGET_URL}"
    echo -e "Data: $(date '+%Y-%m-%d %H:%M:%S')"
    echo ""
}

print_result() {
    local status=$1
    local message=$2
    
    case $status in
        "pass")
            echo -e "${GREEN}✅${NC} $message"
            ((PASSED++))
            ;;
        "fail")
            echo -e "${RED}❌${NC} $message"
            ((FAILED++))
            ;;
        "warning")
            echo -e "${YELLOW}⚠️${NC}  $message"
            ((WARNINGS++))
            ;;
    esac
}

print_summary() {
    echo ""
    echo -e "${CYAN}========================================${NC}"
    echo -e "${CYAN}Resumo${NC}"
    echo -e "${CYAN}========================================${NC}"
    echo -e "${GREEN}Passou:${NC}   $PASSED"
    echo -e "${RED}Falhou:${NC}   $FAILED"
    echo -e "${YELLOW}Avisos:${NC}   $WARNINGS"
    echo ""
    
    if [ $FAILED -eq 0 ]; then
        echo -e "${GREEN}✅ Todos os testes passaram!${NC}"
        return 0
    else
        echo -e "${RED}❌ Alguns testes falharam${NC}"
        return 1
    fi
}

#############################################
# Testes
#############################################

test_site_loads() {
    echo -e "${BLUE}[1/6] Testando carregamento do site...${NC}"
    echo ""
    
    local response
    response=$(curl -s -o /dev/null -w "%{http_code}" "$TARGET_URL" 2>&1)
    
    if [ "$response" = "200" ]; then
        print_result "pass" "Site carrega com sucesso (HTTP 200)"
    else
        print_result "fail" "Site não carrega corretamente (HTTP $response)"
    fi
    
    echo ""
}

test_https_redirect() {
    echo -e "${BLUE}[2/6] Testando redirecionamento HTTPS...${NC}"
    echo ""
    
    local http_url="${TARGET_URL/https:/http:}"
    local response
    response=$(curl -s -o /dev/null -w "%{http_code}" -L "$http_url" 2>&1)
    
    if [ "$response" = "200" ]; then
        print_result "pass" "HTTP redireciona para HTTPS"
    else
        print_result "warning" "Redirecionamento HTTP pode não estar funcionando"
    fi
    
    echo ""
}

test_stripe_resources() {
    echo -e "${BLUE}[3/6] Testando recursos do Stripe...${NC}"
    echo ""
    
    # Verificar se CSP permite Stripe
    local csp
    csp=$(curl -sI "$TARGET_URL" | grep -i "content-security-policy:" | cut -d: -f2-)
    
    if echo "$csp" | grep -q "stripe.com"; then
        print_result "pass" "CSP permite domínios do Stripe"
    else
        print_result "fail" "CSP não permite domínios do Stripe"
    fi
    
    # Testar conectividade com Stripe
    if curl -s -o /dev/null -w "%{http_code}" "https://js.stripe.com/v3/" | grep -q "200"; then
        print_result "pass" "Stripe JS acessível"
    else
        print_result "warning" "Stripe JS pode não estar acessível"
    fi
    
    echo ""
}

test_mercadopago_resources() {
    echo -e "${BLUE}[4/6] Testando recursos do MercadoPago...${NC}"
    echo ""
    
    # Verificar se CSP permite MercadoPago
    local csp
    csp=$(curl -sI "$TARGET_URL" | grep -i "content-security-policy:" | cut -d: -f2-)
    
    if echo "$csp" | grep -q "mercadopago.com"; then
        print_result "pass" "CSP permite domínios do MercadoPago"
    else
        print_result "fail" "CSP não permite domínios do MercadoPago"
    fi
    
    # Testar conectividade com MercadoPago
    if curl -s -o /dev/null -w "%{http_code}" "https://api.mercadopago.com" | grep -q "200\|301\|302"; then
        print_result "pass" "MercadoPago API acessível"
    else
        print_result "warning" "MercadoPago API pode não estar acessível"
    fi
    
    echo ""
}

test_supabase_resources() {
    echo -e "${BLUE}[5/6] Testando recursos do Supabase...${NC}"
    echo ""
    
    # Verificar se CSP permite Supabase
    local csp
    csp=$(curl -sI "$TARGET_URL" | grep -i "content-security-policy:" | cut -d: -f2-)
    
    if echo "$csp" | grep -q "supabase.co"; then
        print_result "pass" "CSP permite domínios do Supabase"
    else
        print_result "fail" "CSP não permite domínios do Supabase"
    fi
    
    echo ""
}

test_websocket_support() {
    echo -e "${BLUE}[6/6] Testando suporte a WebSocket...${NC}"
    echo ""
    
    # Verificar se CSP permite WebSocket
    local csp
    csp=$(curl -sI "$TARGET_URL" | grep -i "content-security-policy:" | cut -d: -f2-)
    
    if echo "$csp" | grep -q "wss://"; then
        print_result "pass" "CSP permite conexões WebSocket"
    else
        print_result "warning" "CSP pode não permitir WebSocket"
    fi
    
    echo ""
}

#############################################
# Checklist manual
#############################################

print_manual_checklist() {
    echo -e "${CYAN}========================================${NC}"
    echo -e "${CYAN}Checklist de Testes Manuais${NC}"
    echo -e "${CYAN}========================================${NC}"
    echo ""
    echo "Execute os seguintes testes manualmente:"
    echo ""
    echo "[ ] 1. Acessar $TARGET_URL no navegador"
    echo "[ ] 2. Abrir DevTools (F12) e verificar Console"
    echo "[ ] 3. Verificar que não há erros de CSP"
    echo "[ ] 4. Testar fluxo completo de agendamento"
    echo "[ ] 5. Testar checkout Stripe (se aplicável)"
    echo "[ ] 6. Testar checkout MercadoPago (se aplicável)"
    echo "[ ] 7. Verificar que Supabase conecta"
    echo "[ ] 8. Verificar que WebSockets funcionam"
    echo "[ ] 9. Testar todas as funcionalidades críticas"
    echo ""
    echo "Comandos úteis:"
    echo ""
    echo "# Verificar headers no navegador"
    echo "# DevTools > Network > Selecionar documento > Headers"
    echo ""
    echo "# Verificar erros de CSP no console"
    echo "# DevTools > Console > Filtrar por 'CSP'"
    echo ""
    echo "# Validar headers"
    echo "./validate-security-headers.sh $TARGET_URL"
    echo ""
    echo "# Verificar score externo"
    echo "https://securityheaders.com/?q=${TARGET_URL#https://}"
    echo ""
}

#############################################
# Main execution
#############################################

main() {
    print_banner
    
    # Testes automatizados
    test_site_loads
    test_https_redirect
    test_stripe_resources
    test_mercadopago_resources
    test_supabase_resources
    test_websocket_support
    
    # Resumo
    print_summary
    local exit_code=$?
    
    echo ""
    
    # Checklist manual
    print_manual_checklist
    
    exit $exit_code
}

# Executar
main
