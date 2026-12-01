#!/bin/bash

#############################################
# Script Principal de Configuração de Security Headers
# 
# Este script aplica correções de security headers no Nginx
# de forma segura, com backup automático e validação.
#
# Funcionalidades:
# - Detecta estrutura do Nginx automaticamente
# - Cria backup da configuração atual
# - Remove headers duplicados
# - Insere novo bloco consolidado de security headers
# - Valida configuração antes de aplicar
# - Rollback automático em caso de erro
#
# Usage: sudo ./configure-security-headers.sh [OPTIONS]
#
# Options:
#   --domain DOMAIN     Domínio a configurar (padrão: voceagenda.app)
#   --dry-run           Simular mudanças sem aplicar
#   --csp-mode MODE     Modo CSP: strict ou compatible (padrão: compatible)
#   --no-cors           Não incluir headers CORS
#   --help              Mostrar esta ajuda
#
# Example:
#   sudo ./configure-security-headers.sh --domain voceagenda.app --dry-run
#   sudo ./configure-security-headers.sh --domain voceagenda.app --csp-mode strict
#############################################

set -uo pipefail

# Importar módulos
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/nginx-backup-module.sh"
source "$SCRIPT_DIR/nginx-structure-detection.sh"
source "$SCRIPT_DIR/nginx-header-cleanup.sh"
source "$SCRIPT_DIR/nginx-security-headers-template.sh"

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Variáveis padrão
DOMAIN="voceagenda.app"
DRY_RUN="no"
CSP_MODE="compatible"
INCLUDE_CORS="yes"
BACKUP_PATH=""

#############################################
# Funções auxiliares
#############################################

print_banner() {
    echo -e "${CYAN}========================================${NC}"
    echo -e "${CYAN}Security Headers Configuration Script${NC}"
    echo -e "${CYAN}========================================${NC}"
    echo ""
}

print_usage() {
    cat << EOF
Usage: sudo $0 [OPTIONS]

Options:
  --domain DOMAIN     Domínio a configurar (padrão: voceagenda.app)
  --dry-run           Simular mudanças sem aplicar
  --csp-mode MODE     Modo CSP: strict ou compatible (padrão: compatible)
  --no-cors           Não incluir headers CORS
  --help              Mostrar esta ajuda

Examples:
  sudo $0 --domain voceagenda.app --dry-run
  sudo $0 --domain voceagenda.app --csp-mode strict
  sudo $0 --domain voceagenda.app --no-cors

Modes:
  - compatible: CSP com 'unsafe-inline' e 'unsafe-eval' (mais compatível)
  - strict: CSP sem 'unsafe-inline' e 'unsafe-eval' (mais seguro)

EOF
}

check_root() {
    if [ "$EUID" -ne 0 ] && [ "$DRY_RUN" = "no" ]; then
        echo -e "${RED}Erro: Este script precisa ser executado como root (sudo)${NC}"
        echo -e "${YELLOW}Dica: Use --dry-run para simular sem permissões de root${NC}"
        exit 1
    fi
}

check_nginx() {
    if ! command -v nginx >/dev/null 2>&1; then
        echo -e "${RED}Erro: Nginx não está instalado${NC}"
        exit 1
    fi
    echo -e "${GREEN}✓ Nginx encontrado${NC}"
}

#############################################
# Fluxo principal
#############################################

step_1_detect_structure() {
    echo -e "${BLUE}[1/8] Detectando estrutura do Nginx...${NC}"
    echo ""
    
    if ! detect_nginx_structure; then
        echo -e "${RED}Erro: Falha ao detectar estrutura do Nginx${NC}"
        exit 1
    fi
    
    echo ""
    echo -e "${GREEN}✓ Estrutura detectada: $NGINX_STRUCTURE${NC}"
    echo -e "${GREEN}✓ Diretório de configuração: $NGINX_SITES_AVAILABLE${NC}"
    echo ""
}

step_2_find_config() {
    echo -e "${BLUE}[2/8] Localizando arquivo de configuração...${NC}"
    echo ""
    
    CONFIG_FILE=$(find_domain_config "$DOMAIN")
    
    if [ -z "$CONFIG_FILE" ]; then
        echo -e "${RED}Erro: Configuração não encontrada para domínio: $DOMAIN${NC}"
        exit 1
    fi
    
    echo ""
    echo -e "${GREEN}✓ Configuração encontrada: $CONFIG_FILE${NC}"
    echo ""
}

step_3_analyze_current() {
    echo -e "${BLUE}[3/8] Analisando headers atuais...${NC}"
    echo ""
    
    analyze_headers "$CONFIG_FILE"
    
    echo ""
}

step_4_create_backup() {
    echo -e "${BLUE}[4/8] Criando backup da configuração...${NC}"
    echo ""
    
    if [ "$DRY_RUN" = "yes" ]; then
        echo -e "${YELLOW}[DRY-RUN] Backup seria criado${NC}"
        BACKUP_PATH="${CONFIG_FILE}.backup.DRYRUN"
    else
        BACKUP_PATH=$(create_backup "$CONFIG_FILE")
        
        if [ -z "$BACKUP_PATH" ]; then
            echo -e "${RED}Erro: Falha ao criar backup${NC}"
            exit 1
        fi
    fi
    
    echo ""
    echo -e "${GREEN}✓ Backup: $BACKUP_PATH${NC}"
    echo ""
}

step_5_remove_old_headers() {
    echo -e "${BLUE}[5/8] Removendo headers antigos/duplicados...${NC}"
    echo ""
    
    local mode="apply"
    if [ "$DRY_RUN" = "yes" ]; then
        mode="dry-run"
    fi
    
    if ! remove_all_security_headers "$CONFIG_FILE" "$mode"; then
        echo -e "${RED}Erro: Falha ao remover headers antigos${NC}"
        if [ "$DRY_RUN" = "no" ]; then
            echo -e "${YELLOW}Restaurando backup...${NC}"
            restore_backup "$CONFIG_FILE"
        fi
        exit 1
    fi
    
    echo ""
}

step_6_insert_new_headers() {
    echo -e "${BLUE}[6/8] Inserindo novo bloco de security headers...${NC}"
    echo ""
    
    local mode="apply"
    if [ "$DRY_RUN" = "yes" ]; then
        mode="dry-run"
    fi
    
    if ! insert_security_headers_block "$CONFIG_FILE" "$mode" "$CSP_MODE" "$INCLUDE_CORS"; then
        echo -e "${RED}Erro: Falha ao inserir headers${NC}"
        if [ "$DRY_RUN" = "no" ]; then
            echo -e "${YELLOW}Restaurando backup...${NC}"
            restore_backup "$CONFIG_FILE"
        fi
        exit 1
    fi
    
    echo ""
}

step_7_validate_config() {
    echo -e "${BLUE}[7/8] Validando configuração do Nginx...${NC}"
    echo ""
    
    if [ "$DRY_RUN" = "yes" ]; then
        echo -e "${YELLOW}[DRY-RUN] Validação seria executada${NC}"
    else
        if ! validate_nginx_config; then
            echo -e "${RED}Erro: Configuração inválida!${NC}"
            echo -e "${YELLOW}Restaurando backup...${NC}"
            restore_backup "$CONFIG_FILE"
            echo -e "${GREEN}✓ Backup restaurado${NC}"
            exit 1
        fi
    fi
    
    echo ""
}

step_8_reload_nginx() {
    echo -e "${BLUE}[8/8] Recarregando Nginx...${NC}"
    echo ""
    
    if [ "$DRY_RUN" = "yes" ]; then
        echo -e "${YELLOW}[DRY-RUN] Nginx seria recarregado${NC}"
    else
        if ! reload_nginx; then
            echo -e "${RED}Erro: Falha ao recarregar Nginx!${NC}"
            echo -e "${YELLOW}Restaurando backup...${NC}"
            restore_backup "$CONFIG_FILE"
            validate_nginx_config
            reload_nginx
            echo -e "${GREEN}✓ Backup restaurado e Nginx recarregado${NC}"
            exit 1
        fi
    fi
    
    echo ""
}

print_summary() {
    echo -e "${CYAN}========================================${NC}"
    echo -e "${CYAN}Resumo${NC}"
    echo -e "${CYAN}========================================${NC}"
    echo ""
    echo -e "Domínio:           $DOMAIN"
    echo -e "Arquivo:           $CONFIG_FILE"
    echo -e "Backup:            $BACKUP_PATH"
    echo -e "Modo CSP:          $CSP_MODE"
    echo -e "CORS incluído:     $INCLUDE_CORS"
    echo ""
    
    if [ "$DRY_RUN" = "yes" ]; then
        echo -e "${YELLOW}[DRY-RUN] Nenhuma mudança foi aplicada${NC}"
        echo -e "${YELLOW}Execute sem --dry-run para aplicar as mudanças${NC}"
    else
        echo -e "${GREEN}✓ Configuração aplicada com sucesso!${NC}"
        echo ""
        echo -e "${BLUE}Próximos passos:${NC}"
        echo -e "1. Validar headers: ./validate-security-headers.sh https://$DOMAIN"
        echo -e "2. Testar integrações (Stripe, MercadoPago, Supabase)"
        echo -e "3. Verificar console do navegador (sem erros CSP)"
        echo -e "4. Verificar score: https://securityheaders.com/?q=$DOMAIN"
    fi
    
    echo ""
}

#############################################
# Parse argumentos
#############################################

while [[ $# -gt 0 ]]; do
    case $1 in
        --domain)
            DOMAIN="$2"
            shift 2
            ;;
        --dry-run)
            DRY_RUN="yes"
            shift
            ;;
        --csp-mode)
            CSP_MODE="$2"
            if [ "$CSP_MODE" != "strict" ] && [ "$CSP_MODE" != "compatible" ]; then
                echo -e "${RED}Erro: Modo CSP inválido: $CSP_MODE${NC}"
                echo -e "${YELLOW}Use 'strict' ou 'compatible'${NC}"
                exit 1
            fi
            shift 2
            ;;
        --no-cors)
            INCLUDE_CORS="no"
            shift
            ;;
        --help)
            print_usage
            exit 0
            ;;
        *)
            echo -e "${RED}Erro: Opção desconhecida: $1${NC}"
            print_usage
            exit 1
            ;;
    esac
done

#############################################
# Main execution
#############################################

main() {
    print_banner
    
    # Verificações iniciais
    check_root
    check_nginx
    
    echo ""
    
    # Executar passos
    step_1_detect_structure
    step_2_find_config
    step_3_analyze_current
    step_4_create_backup
    step_5_remove_old_headers
    step_6_insert_new_headers
    step_7_validate_config
    step_8_reload_nginx
    
    # Resumo final
    print_summary
    
    exit 0
}

# Executar
main
