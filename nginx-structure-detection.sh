#!/bin/bash

# ========================================
# Módulo de Detecção de Estrutura Nginx
# ========================================
# 
# Este módulo detecta a estrutura de configuração do Nginx
# e localiza arquivos de configuração de domínios.
#
# Suporta:
# - Debian/Ubuntu (sites-available/sites-enabled)
# - CentOS/RHEL (conf.d)
# - Painéis (BT-Panel/aaPanel)
# - Configuração customizada
#
# Uso:
#   source nginx-structure-detection.sh
#   detect_nginx_structure
#   find_domain_config "voceagenda.app"

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Variáveis globais para armazenar estrutura detectada
NGINX_STRUCTURE=""
NGINX_CONFIG_DIR=""
NGINX_SITES_AVAILABLE=""
NGINX_SITES_ENABLED=""

# ========================================
# Função: detect_nginx_structure
# ========================================
# Detecta a estrutura de configuração do Nginx
#
# Output:
#   Mensagens de status (stderr)
#   Tipo de estrutura detectada (stdout)
#
# Retorna:
#   0 - Sucesso
#   1 - Nginx não encontrado ou estrutura não reconhecida
detect_nginx_structure() {
    # Verificar se Nginx está instalado
    if ! command -v nginx >/dev/null 2>&1; then
        echo -e "${RED}Erro: Nginx não está instalado${NC}" >&2
        return 1
    fi
    
    # Obter diretório de configuração principal
    local nginx_conf
    nginx_conf=$(nginx -t 2>&1 | grep -o 'configuration file [^ ]*' | head -1 | awk '{print $3}')
    
    if [ -z "$nginx_conf" ]; then
        nginx_conf=$(nginx -V 2>&1 | grep -o 'conf-path=[^ ]*' | cut -d= -f2)
    fi
    
    if [ -z "$nginx_conf" ]; then
        nginx_conf="/etc/nginx/nginx.conf"
    fi
    
    if [ ! -f "$nginx_conf" ]; then
        echo -e "${RED}Erro: Arquivo de configuração do Nginx não encontrado: $nginx_conf${NC}" >&2
        return 1
    fi
    
    NGINX_CONFIG_DIR=$(dirname "$nginx_conf")
    echo -e "${BLUE}Diretório de configuração do Nginx: $NGINX_CONFIG_DIR${NC}" >&2
    
    # Detectar estrutura Debian/Ubuntu (sites-available/sites-enabled)
    if [ -d "$NGINX_CONFIG_DIR/sites-available" ] && [ -d "$NGINX_CONFIG_DIR/sites-enabled" ]; then
        NGINX_STRUCTURE="debian"
        NGINX_SITES_AVAILABLE="$NGINX_CONFIG_DIR/sites-available"
        NGINX_SITES_ENABLED="$NGINX_CONFIG_DIR/sites-enabled"
        echo -e "${GREEN}✓ Estrutura detectada: Debian/Ubuntu (sites-available/sites-enabled)${NC}" >&2
        echo "debian"
        return 0
    fi
    
    # Detectar estrutura CentOS/RHEL (conf.d)
    if [ -d "$NGINX_CONFIG_DIR/conf.d" ]; then
        NGINX_STRUCTURE="centos"
        NGINX_SITES_AVAILABLE="$NGINX_CONFIG_DIR/conf.d"
        NGINX_SITES_ENABLED="$NGINX_CONFIG_DIR/conf.d"
        echo -e "${GREEN}✓ Estrutura detectada: CentOS/RHEL (conf.d)${NC}" >&2
        echo "centos"
        return 0
    fi
    
    # Detectar BT-Panel/aaPanel
    if [ -d "/www/server/panel" ]; then
        # Verificar diretório de vhosts do painel
        if [ -d "/www/server/panel/vhost/nginx" ]; then
            NGINX_STRUCTURE="btpanel"
            NGINX_SITES_AVAILABLE="/www/server/panel/vhost/nginx"
            NGINX_SITES_ENABLED="/www/server/panel/vhost/nginx"
            echo -e "${GREEN}✓ Estrutura detectada: BT-Panel/aaPanel (panel/vhost)${NC}" >&2
            echo "btpanel"
            return 0
        fi
        # Fallback para diretório antigo
        if [ -d "/www/server/nginx/conf/vhost" ]; then
            NGINX_STRUCTURE="btpanel"
            NGINX_SITES_AVAILABLE="/www/server/nginx/conf/vhost"
            NGINX_SITES_ENABLED="/www/server/nginx/conf/vhost"
            echo -e "${GREEN}✓ Estrutura detectada: BT-Panel/aaPanel (nginx/conf/vhost)${NC}" >&2
            echo "btpanel"
            return 0
        fi
    fi
    
    # Detectar estrutura customizada através do nginx.conf
    local include_dirs
    include_dirs=$(grep -E '^\s*include\s+' "$nginx_conf" | grep -v mime.types | awk '{print $2}' | tr -d ';')
    
    if [ -n "$include_dirs" ]; then
        # Pegar o primeiro diretório de includes
        local first_include
        first_include=$(echo "$include_dirs" | head -n1)
        
        # Expandir wildcards
        local include_dir
        include_dir=$(dirname "$first_include")
        
        if [ -d "$include_dir" ]; then
            NGINX_STRUCTURE="custom"
            NGINX_SITES_AVAILABLE="$include_dir"
            NGINX_SITES_ENABLED="$include_dir"
            echo -e "${YELLOW}⚠ Estrutura customizada detectada: $include_dir${NC}" >&2
            echo "custom"
            return 0
        fi
    fi
    
    echo -e "${RED}Erro: Não foi possível detectar estrutura do Nginx${NC}" >&2
    return 1
}

# ========================================
# Função: find_domain_config
# ========================================
# Localiza o arquivo de configuração de um domínio
#
# Parâmetros:
#   $1 - Nome do domínio (ex: voceagenda.app)
#
# Output:
#   Caminho do arquivo de configuração (stdout)
#
# Retorna:
#   0 - Arquivo encontrado
#   1 - Arquivo não encontrado
find_domain_config() {
    local domain="$1"
    
    if [ -z "$domain" ]; then
        echo -e "${RED}Erro: Nome do domínio não fornecido${NC}" >&2
        return 1
    fi
    
    # Detectar estrutura se ainda não foi detectada
    if [ -z "$NGINX_STRUCTURE" ]; then
        if ! detect_nginx_structure >/dev/null; then
            return 1
        fi
    fi
    
    echo -e "${BLUE}Procurando configuração para domínio: $domain${NC}" >&2
    
    # Padrões de nome de arquivo a procurar
    local patterns=(
        "$domain.conf"
        "$domain"
        "${domain}.conf"
        "www.${domain}.conf"
        "www.${domain}"
    )
    
    # Procurar em sites-available primeiro
    for pattern in "${patterns[@]}"; do
        local config_file="$NGINX_SITES_AVAILABLE/$pattern"
        if [ -f "$config_file" ]; then
            # Verificar se o arquivo realmente contém o domínio
            if grep -q "server_name.*$domain" "$config_file" 2>/dev/null; then
                echo -e "${GREEN}✓ Configuração encontrada: $config_file${NC}" >&2
                echo "$config_file"
                return 0
            fi
        fi
    done
    
    # Se não encontrou, procurar em todos os arquivos .conf
    echo -e "${YELLOW}Procurando em todos os arquivos de configuração...${NC}" >&2
    
    local found_file
    found_file=$(grep -l "server_name.*$domain" "$NGINX_SITES_AVAILABLE"/*.conf 2>/dev/null | head -n1)
    
    if [ -n "$found_file" ]; then
        echo -e "${GREEN}✓ Configuração encontrada: $found_file${NC}" >&2
        echo "$found_file"
        return 0
    fi
    
    echo -e "${RED}Erro: Configuração não encontrada para domínio: $domain${NC}" >&2
    return 1
}

# ========================================
# Função: get_server_block
# ========================================
# Extrai o bloco server de um arquivo de configuração
#
# Parâmetros:
#   $1 - Caminho do arquivo de configuração
#   $2 - Porta do server block (opcional, padrão: 443)
#
# Output:
#   Conteúdo do bloco server (stdout)
#
# Retorna:
#   0 - Sucesso
#   1 - Bloco não encontrado
get_server_block() {
    local config_file="$1"
    local port="${2:-443}"
    
    if [ ! -f "$config_file" ]; then
        echo -e "${RED}Erro: Arquivo não encontrado: $config_file${NC}" >&2
        return 1
    fi
    
    # Usar awk para extrair o bloco server que escuta na porta especificada
    awk -v port="$port" '
        /server[[:space:]]*{/ {
            in_server=1
            brace_count=1
            server_content=$0 "\n"
            next
        }
        in_server {
            server_content = server_content $0 "\n"
            
            # Contar chaves
            gsub(/[^{]/, "", temp=$0)
            brace_count += length(temp)
            gsub(/[^}]/, "", temp=$0)
            brace_count -= length(temp)
            
            # Se fechou o bloco server
            if (brace_count == 0) {
                # Verificar se este server escuta na porta desejada
                if (server_content ~ "listen[[:space:]]+" port) {
                    print server_content
                    exit 0
                }
                in_server=0
                server_content=""
            }
        }
    ' "$config_file"
    
    return 0
}

# ========================================
# Função: validate_nginx_config
# ========================================
# Valida a configuração do Nginx
#
# Output:
#   Resultado do nginx -t (stderr)
#
# Retorna:
#   0 - Configuração válida
#   1 - Configuração inválida
validate_nginx_config() {
    echo -e "${BLUE}Validando configuração do Nginx...${NC}" >&2
    
    local output
    output=$(nginx -t 2>&1)
    local exit_code=$?
    
    if [ $exit_code -eq 0 ]; then
        echo -e "${GREEN}✓ Configuração do Nginx válida${NC}" >&2
        return 0
    else
        echo -e "${RED}✗ Configuração do Nginx inválida:${NC}" >&2
        echo "$output" >&2
        return 1
    fi
}

# ========================================
# Função: reload_nginx
# ========================================
# Recarrega a configuração do Nginx
#
# Retorna:
#   0 - Reload bem-sucedido
#   1 - Falha no reload
reload_nginx() {
    echo -e "${BLUE}Recarregando Nginx...${NC}" >&2
    
    # Tentar systemctl primeiro
    if command -v systemctl >/dev/null 2>&1; then
        if systemctl reload nginx 2>/dev/null; then
            echo -e "${GREEN}✓ Nginx recarregado com sucesso (systemctl)${NC}" >&2
            return 0
        fi
    fi
    
    # Fallback para service
    if command -v service >/dev/null 2>&1; then
        if service nginx reload 2>/dev/null; then
            echo -e "${GREEN}✓ Nginx recarregado com sucesso (service)${NC}" >&2
            return 0
        fi
    fi
    
    # Fallback para nginx -s reload
    if nginx -s reload 2>/dev/null; then
        echo -e "${GREEN}✓ Nginx recarregado com sucesso (nginx -s reload)${NC}" >&2
        return 0
    fi
    
    echo -e "${RED}✗ Falha ao recarregar Nginx${NC}" >&2
    return 1
}

# ========================================
# Função: list_all_domains
# ========================================
# Lista todos os domínios configurados no Nginx
#
# Output:
#   Lista de domínios (stdout)
#
# Retorna:
#   0 - Sucesso
list_all_domains() {
    # Detectar estrutura se ainda não foi detectada
    if [ -z "$NGINX_STRUCTURE" ]; then
        if ! detect_nginx_structure >/dev/null; then
            return 1
        fi
    fi
    
    echo -e "${BLUE}Domínios configurados no Nginx:${NC}" >&2
    echo "" >&2
    
    # Procurar todos os server_name em arquivos de configuração
    local domains
    domains=$(grep -h "server_name" "$NGINX_SITES_AVAILABLE"/*.conf 2>/dev/null | \
              sed 's/.*server_name[[:space:]]*//; s/;.*//; s/[[:space:]]*$//' | \
              tr ' ' '\n' | \
              grep -v '^$' | \
              sort -u)
    
    if [ -z "$domains" ]; then
        echo -e "${YELLOW}Nenhum domínio encontrado${NC}" >&2
        return 1
    fi
    
    local count=0
    while IFS= read -r domain; do
        count=$((count + 1))
        echo -e "${GREEN}[$count]${NC} $domain" >&2
    done <<< "$domains"
    
    echo "" >&2
    echo -e "${BLUE}Total: $count domínio(s)${NC}" >&2
    
    # Retornar lista para stdout
    echo "$domains"
    return 0
}

# Se o script for executado diretamente (não sourced), mostrar ajuda
if [ "${BASH_SOURCE[0]}" = "${0}" ]; then
    echo "Módulo de Detecção de Estrutura Nginx"
    echo ""
    echo "Este é um módulo de funções. Use 'source' para importar:"
    echo "  source nginx-structure-detection.sh"
    echo ""
    echo "Funções disponíveis:"
    echo "  - detect_nginx_structure"
    echo "  - find_domain_config <domínio>"
    echo "  - get_server_block <arquivo> [porta]"
    echo "  - validate_nginx_config"
    echo "  - reload_nginx"
    echo "  - list_all_domains"
    echo ""
    echo "Exemplo:"
    echo "  detect_nginx_structure"
    echo "  find_domain_config voceagenda.app"
    echo "  validate_nginx_config"
fi
