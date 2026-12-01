#!/bin/bash

#############################################
# Security Headers Validation Script
# 
# Valida security headers HTTP do site voceagenda.app
# Verifica:
# - Unicidade de cada header (não duplicados)
# - Valores corretos dos headers
# - Ausência de unsafe-inline/unsafe-eval no CSP
# - CORS não-wildcard
#
# Usage: ./validate-security-headers.sh [URL]
# Example: ./validate-security-headers.sh https://voceagenda.app
#############################################

set -uo pipefail

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Contadores
PASSED=0
FAILED=0
WARNINGS=0

# URL alvo
TARGET_URL="${1:-https://voceagenda.app}"

# Headers esperados e seus valores
declare -A EXPECTED_HEADERS=(
    ["x-frame-options"]="SAMEORIGIN"
    ["x-content-type-options"]="nosniff"
    ["x-xss-protection"]="1; mode=block"
    ["referrer-policy"]="strict-origin-when-cross-origin"
)

# Headers que devem estar presentes (mas valor pode variar)
REQUIRED_HEADERS=(
    "content-security-policy"
    "permissions-policy"
    "strict-transport-security"
)

#############################################
# Funções auxiliares
#############################################

print_header() {
    echo -e "${BLUE}========================================${NC}"
    echo -e "${BLUE}Security Headers Validation${NC}"
    echo -e "${BLUE}========================================${NC}"
    echo -e "Target: ${TARGET_URL}"
    echo -e "Timestamp: $(date '+%Y-%m-%d %H:%M:%S')"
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
    echo -e "${BLUE}========================================${NC}"
    echo -e "${BLUE}Summary${NC}"
    echo -e "${BLUE}========================================${NC}"
    echo -e "${GREEN}Passed:${NC}   $PASSED"
    echo -e "${RED}Failed:${NC}   $FAILED"
    echo -e "${YELLOW}Warnings:${NC} $WARNINGS"
    echo ""
    
    local total=$((PASSED + FAILED))
    if [ $total -gt 0 ]; then
        echo -e "Score: ${PASSED}/${total} checks passed"
    fi
    echo ""
}

#############################################
# Função principal de validação
#############################################

fetch_headers() {
    echo -e "${BLUE}Fetching headers from ${TARGET_URL}...${NC}"
    echo ""
    
    # Fazer requisição e capturar headers
    # Usar -s para silent, -I para headers only, -k para aceitar certificados self-signed
    RESPONSE=$(curl -sIk "$TARGET_URL" 2>&1)
    
    if [ $? -ne 0 ]; then
        echo -e "${RED}Error: Failed to fetch headers from ${TARGET_URL}${NC}"
        echo "$RESPONSE"
        exit 1
    fi
    
    # Armazenar todos os headers
    HEADERS="$RESPONSE"
}

check_header_uniqueness() {
    local header_name=$1
    local header_name_lower=$(echo "$header_name" | tr '[:upper:]' '[:lower:]')
    
    # Contar quantas vezes o header aparece (case insensitive)
    local count=$(echo "$HEADERS" | grep -i "^${header_name}:" | wc -l)
    
    if [ "$count" -eq 0 ]; then
        print_result "fail" "${header_name}: NOT PRESENT"
        return 1
    elif [ "$count" -eq 1 ]; then
        return 0
    else
        print_result "fail" "${header_name}: DUPLICATED (appears ${count} times)"
        return 1
    fi
}

check_header_value() {
    local header_name=$1
    local expected_value=$2
    
    # Extrair todos os valores do header (case insensitive)
    local all_values=$(echo "$HEADERS" | grep -i "^${header_name}:" | cut -d: -f2- | sed 's/^[[:space:]]*//;s/[[:space:]]*$//' | tr -d '\r')
    local first_value=$(echo "$all_values" | head -n1)
    
    if [ -z "$first_value" ]; then
        return 1
    fi
    
    # Comparar valores (case insensitive)
    if [ "$(echo "$first_value" | tr '[:upper:]' '[:lower:]')" = "$(echo "$expected_value" | tr '[:upper:]' '[:lower:]')" ]; then
        print_result "pass" "${header_name}: ${first_value} ✓"
        return 0
    else
        print_result "fail" "${header_name}: expected '${expected_value}', got '${first_value}'"
        return 1
    fi
}

check_csp_safety() {
    local csp=$(echo "$HEADERS" | grep -i "^content-security-policy:" | head -n1 | cut -d: -f2- | tr -d '\r')
    
    if [ -z "$csp" ]; then
        print_result "fail" "Content-Security-Policy: NOT PRESENT"
        return 1
    fi
    
    # Verificar unicidade primeiro
    local count=$(echo "$HEADERS" | grep -i "^content-security-policy:" | wc -l)
    if [ "$count" -gt 1 ]; then
        # Já foi reportado pela verificação de unicidade
        # Mas vamos verificar unsafe mesmo assim
        :
    fi
    
    # Verificar ausência de unsafe-inline e unsafe-eval
    local has_unsafe_inline=0
    local has_unsafe_eval=0
    
    if echo "$csp" | grep -q "'unsafe-inline'"; then
        has_unsafe_inline=1
    fi
    
    if echo "$csp" | grep -q "'unsafe-eval'"; then
        has_unsafe_eval=1
    fi
    
    # Reportar problemas
    if [ $has_unsafe_inline -eq 1 ] && [ $has_unsafe_eval -eq 1 ]; then
        print_result "fail" "Content-Security-Policy: contains 'unsafe-inline' AND 'unsafe-eval' (INSECURE)"
        return 1
    elif [ $has_unsafe_eval -eq 1 ]; then
        print_result "fail" "Content-Security-Policy: contains 'unsafe-eval' (INSECURE)"
        return 1
    elif [ $has_unsafe_inline -eq 1 ]; then
        print_result "warning" "Content-Security-Policy: contains 'unsafe-inline' (should use nonces)"
        return 0
    else
        print_result "pass" "Content-Security-Policy: no unsafe directives ✓"
        return 0
    fi
}

check_cors() {
    local cors=$(echo "$HEADERS" | grep -i "^access-control-allow-origin:" | head -n1 | cut -d: -f2- | sed 's/^[[:space:]]*//;s/[[:space:]]*$//' | tr -d '\r')
    
    if [ -z "$cors" ]; then
        print_result "pass" "Access-Control-Allow-Origin: not present (CORS not enabled) ✓"
        return 0
    fi
    
    # Verificar unicidade
    if ! check_header_uniqueness "access-control-allow-origin"; then
        return 1
    fi
    
    # Verificar se não é wildcard
    if [ "$cors" = "*" ]; then
        print_result "fail" "Access-Control-Allow-Origin: wildcard '*' (INSECURE)"
        return 1
    else
        print_result "pass" "Access-Control-Allow-Origin: ${cors} (not wildcard) ✓"
        return 0
    fi
}

check_required_header() {
    local header_name=$1
    
    if ! check_header_uniqueness "$header_name"; then
        return 1
    fi
    
    local value=$(echo "$HEADERS" | grep -i "^${header_name}:" | head -n1 | cut -d: -f2- | sed 's/^[[:space:]]*//;s/[[:space:]]*$//' | tr -d '\r')
    print_result "pass" "${header_name}: present and unique ✓"
    return 0
}

#############################################
# Main execution
#############################################

main() {
    print_header
    fetch_headers
    
    echo -e "${BLUE}Checking headers...${NC}"
    echo ""
    
    # Verificar headers com valores esperados
    for header in "x-frame-options" "x-content-type-options" "x-xss-protection" "referrer-policy"; do
        if check_header_uniqueness "$header"; then
            check_header_value "$header" "${EXPECTED_HEADERS[$header]}" || true
        fi
    done
    
    # Verificar headers obrigatórios (sem valor específico)
    for header in "${REQUIRED_HEADERS[@]}"; do
        check_required_header "$header" || true
    done
    
    # Verificações especiais
    check_csp_safety || true
    check_cors || true
    
    # Resumo
    print_summary
    
    # Código de saída baseado em falhas
    if [ $FAILED -gt 0 ]; then
        exit 1
    else
        exit 0
    fi
}

# Executar
main
