#!/bin/bash

# ========================================
# Módulo de Limpeza de Headers Nginx
# ========================================
# 
# Este módulo remove headers duplicados de arquivos de configuração Nginx
# preservando comentários e formatação.
#
# Uso:
#   source nginx-header-cleanup.sh
#   remove_duplicate_headers "/etc/nginx/sites-available/mysite.conf"

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Headers de segurança que devem ser únicos
SECURITY_HEADERS=(
    "X-Frame-Options"
    "Content-Security-Policy"
    "Permissions-Policy"
    "Strict-Transport-Security"
    "X-Content-Type-Options"
    "X-XSS-Protection"
    "Referrer-Policy"
    "Access-Control-Allow-Origin"
    "Access-Control-Allow-Methods"
    "Access-Control-Allow-Headers"
    "Access-Control-Allow-Credentials"
)

# ========================================
# Função: find_add_header_lines
# ========================================
# Encontra todas as linhas com add_header no arquivo
#
# Parâmetros:
#   $1 - Caminho do arquivo
#   $2 - Nome do header (opcional)
#
# Output:
#   Números de linha (stdout)
#
# Retorna:
#   0 - Sucesso
find_add_header_lines() {
    local file="$1"
    local header_name="$2"
    
    if [ ! -f "$file" ]; then
        echo -e "${RED}Erro: Arquivo não encontrado: $file${NC}" >&2
        return 1
    fi
    
    if [ -n "$header_name" ]; then
        # Procurar por header específico (case insensitive)
        grep -n "add_header[[:space:]]\+${header_name}" "$file" | cut -d: -f1
    else
        # Procurar por todos os add_header
        grep -n "add_header" "$file" | cut -d: -f1
    fi
    
    return 0
}

# ========================================
# Função: extract_header_info
# ========================================
# Extrai informações de uma linha add_header
#
# Parâmetros:
#   $1 - Linha do add_header
#
# Output:
#   header_name|header_value|has_always (stdout)
#
# Retorna:
#   0 - Sucesso
extract_header_info() {
    local line="$1"
    
    # Remover espaços iniciais e add_header
    line=$(echo "$line" | sed 's/^[[:space:]]*add_header[[:space:]]\+//')
    
    # Extrair nome do header (primeira palavra)
    local header_name
    header_name=$(echo "$line" | awk '{print $1}')
    
    # Extrair valor (tudo entre aspas ou até o ponto e vírgula)
    local header_value
    if echo "$line" | grep -q '"'; then
        header_value=$(echo "$line" | sed 's/[^"]*"\([^"]*\)".*/\1/')
    else
        header_value=$(echo "$line" | sed "s/[^']*'\([^']*\)'.*/\1/")
    fi
    
    # Verificar se tem 'always'
    local has_always="no"
    if echo "$line" | grep -q "always"; then
        has_always="yes"
    fi
    
    echo "${header_name}|${header_value}|${has_always}"
    return 0
}

# ========================================
# Função: remove_duplicate_headers
# ========================================
# Remove headers duplicados de um arquivo de configuração
#
# Parâmetros:
#   $1 - Caminho do arquivo
#   $2 - Modo: "dry-run" ou "apply" (padrão: dry-run)
#
# Output:
#   Relatório de mudanças (stderr)
#
# Retorna:
#   0 - Sucesso
#   1 - Falha
remove_duplicate_headers() {
    local file="$1"
    local mode="${2:-dry-run}"
    
    if [ ! -f "$file" ]; then
        echo -e "${RED}Erro: Arquivo não encontrado: $file${NC}" >&2
        return 1
    fi
    
    echo -e "${BLUE}Analisando headers em: $file${NC}" >&2
    echo "" >&2
    
    local temp_file="${file}.tmp"
    local removed_count=0
    
    # Criar arquivo temporário com conteúdo original
    cp "$file" "$temp_file"
    
    # Para cada header de segurança, verificar duplicatas
    for header in "${SECURITY_HEADERS[@]}"; do
        local lines
        lines=$(find_add_header_lines "$file" "$header")
        
        if [ -z "$lines" ]; then
            continue
        fi
        
        local count
        count=$(echo "$lines" | wc -l)
        
        if [ "$count" -gt 1 ]; then
            echo -e "${YELLOW}⚠ Header duplicado encontrado: $header (${count}x)${NC}" >&2
            
            # Mostrar todas as ocorrências
            while IFS= read -r line_num; do
                local line_content
                line_content=$(sed -n "${line_num}p" "$file")
                echo -e "  Linha $line_num: $line_content" >&2
            done <<< "$lines"
            
            # Remover todas as ocorrências exceto a última
            if [ "$mode" = "apply" ]; then
                # Pegar todas as linhas exceto a última
                local lines_to_remove
                lines_to_remove=$(echo "$lines" | head -n -1)
                
                # Remover linhas do arquivo temporário (de trás para frente para não afetar números de linha)
                while IFS= read -r line_num; do
                    sed -i "${line_num}d" "$temp_file"
                    removed_count=$((removed_count + 1))
                    echo -e "  ${RED}✗ Removida linha $line_num${NC}" >&2
                done <<< "$(echo "$lines_to_remove" | sort -rn)"
                
                echo -e "  ${GREEN}✓ Mantida última ocorrência${NC}" >&2
            else
                echo -e "  ${BLUE}[DRY-RUN] Seriam removidas ${count} - 1 = $((count - 1)) linha(s)${NC}" >&2
                removed_count=$((removed_count + count - 1))
            fi
            
            echo "" >&2
        fi
    done
    
    # Aplicar mudanças se não for dry-run
    if [ "$mode" = "apply" ] && [ "$removed_count" -gt 0 ]; then
        mv "$temp_file" "$file"
        echo -e "${GREEN}✓ $removed_count linha(s) removida(s)${NC}" >&2
    else
        rm -f "$temp_file"
        if [ "$mode" = "dry-run" ]; then
            echo -e "${BLUE}[DRY-RUN] Nenhuma mudança aplicada${NC}" >&2
        else
            echo -e "${GREEN}✓ Nenhum header duplicado encontrado${NC}" >&2
        fi
    fi
    
    return 0
}

# ========================================
# Função: remove_all_security_headers
# ========================================
# Remove TODOS os headers de segurança de um arquivo
# (útil antes de inserir novo bloco consolidado)
#
# Parâmetros:
#   $1 - Caminho do arquivo
#   $2 - Modo: "dry-run" ou "apply" (padrão: dry-run)
#
# Output:
#   Relatório de mudanças (stderr)
#
# Retorna:
#   0 - Sucesso
#   1 - Falha
remove_all_security_headers() {
    local file="$1"
    local mode="${2:-dry-run}"
    
    if [ ! -f "$file" ]; then
        echo -e "${RED}Erro: Arquivo não encontrado: $file${NC}" >&2
        return 1
    fi
    
    echo -e "${BLUE}Removendo todos os security headers de: $file${NC}" >&2
    echo "" >&2
    
    local temp_file="${file}.tmp"
    local removed_count=0
    
    # Criar arquivo temporário
    cp "$file" "$temp_file"
    
    # Para cada header de segurança, remover todas as ocorrências
    for header in "${SECURITY_HEADERS[@]}"; do
        local lines
        lines=$(find_add_header_lines "$file" "$header")
        
        if [ -z "$lines" ]; then
            continue
        fi
        
        local count
        count=$(echo "$lines" | wc -l)
        
        echo -e "${YELLOW}Encontrado: $header (${count}x)${NC}" >&2
        
        if [ "$mode" = "apply" ]; then
            # Remover todas as linhas (de trás para frente)
            while IFS= read -r line_num; do
                local line_content
                line_content=$(sed -n "${line_num}p" "$file")
                echo -e "  ${RED}✗ Removendo linha $line_num: $line_content${NC}" >&2
                sed -i "${line_num}d" "$temp_file"
                removed_count=$((removed_count + 1))
            done <<< "$(echo "$lines" | sort -rn)"
        else
            echo -e "  ${BLUE}[DRY-RUN] Seriam removidas $count linha(s)${NC}" >&2
            removed_count=$((removed_count + count))
        fi
        
        echo "" >&2
    done
    
    # Aplicar mudanças se não for dry-run
    if [ "$mode" = "apply" ] && [ "$removed_count" -gt 0 ]; then
        mv "$temp_file" "$file"
        echo -e "${GREEN}✓ $removed_count linha(s) de security headers removida(s)${NC}" >&2
    else
        rm -f "$temp_file"
        if [ "$mode" = "dry-run" ]; then
            echo -e "${BLUE}[DRY-RUN] Total que seria removido: $removed_count linha(s)${NC}" >&2
        else
            echo -e "${GREEN}✓ Nenhum security header encontrado${NC}" >&2
        fi
    fi
    
    return 0
}

# ========================================
# Função: count_header_occurrences
# ========================================
# Conta quantas vezes um header aparece no arquivo
#
# Parâmetros:
#   $1 - Caminho do arquivo
#   $2 - Nome do header
#
# Output:
#   Número de ocorrências (stdout)
#
# Retorna:
#   0 - Sucesso
count_header_occurrences() {
    local file="$1"
    local header_name="$2"
    
    if [ ! -f "$file" ]; then
        echo "0"
        return 1
    fi
    
    local count
    count=$(grep -ci "add_header[[:space:]]\+${header_name}" "$file" 2>/dev/null || echo "0")
    echo "$count"
    return 0
}

# ========================================
# Função: analyze_headers
# ========================================
# Analisa todos os headers de segurança em um arquivo
#
# Parâmetros:
#   $1 - Caminho do arquivo
#
# Output:
#   Relatório detalhado (stdout)
#
# Retorna:
#   0 - Sucesso
analyze_headers() {
    local file="$1"
    
    if [ ! -f "$file" ]; then
        echo -e "${RED}Erro: Arquivo não encontrado: $file${NC}" >&2
        return 1
    fi
    
    echo -e "${BLUE}========================================${NC}"
    echo -e "${BLUE}Análise de Security Headers${NC}"
    echo -e "${BLUE}========================================${NC}"
    echo -e "Arquivo: $file"
    echo ""
    
    local total_headers=0
    local duplicate_headers=0
    
    for header in "${SECURITY_HEADERS[@]}"; do
        local count
        count=$(count_header_occurrences "$file" "$header")
        
        if [ "$count" -gt 0 ]; then
            total_headers=$((total_headers + count))
            
            if [ "$count" -eq 1 ]; then
                echo -e "${GREEN}✓${NC} $header: $count ocorrência"
            else
                echo -e "${RED}✗${NC} $header: $count ocorrências (DUPLICADO)"
                duplicate_headers=$((duplicate_headers + 1))
            fi
        fi
    done
    
    echo ""
    echo -e "${BLUE}========================================${NC}"
    echo -e "Total de headers: $total_headers"
    echo -e "Headers duplicados: $duplicate_headers"
    
    if [ "$duplicate_headers" -gt 0 ]; then
        echo -e "${YELLOW}⚠ Ação necessária: remover duplicatas${NC}"
    else
        echo -e "${GREEN}✓ Nenhuma duplicata encontrada${NC}"
    fi
    
    return 0
}

# Se o script for executado diretamente (não sourced), mostrar ajuda
if [ "${BASH_SOURCE[0]}" = "${0}" ]; then
    echo "Módulo de Limpeza de Headers Nginx"
    echo ""
    echo "Este é um módulo de funções. Use 'source' para importar:"
    echo "  source nginx-header-cleanup.sh"
    echo ""
    echo "Funções disponíveis:"
    echo "  - find_add_header_lines <arquivo> [header]"
    echo "  - extract_header_info <linha>"
    echo "  - remove_duplicate_headers <arquivo> [dry-run|apply]"
    echo "  - remove_all_security_headers <arquivo> [dry-run|apply]"
    echo "  - count_header_occurrences <arquivo> <header>"
    echo "  - analyze_headers <arquivo>"
    echo ""
    echo "Exemplo:"
    echo "  analyze_headers /etc/nginx/sites-available/mysite.conf"
    echo "  remove_duplicate_headers /etc/nginx/sites-available/mysite.conf dry-run"
    echo "  remove_duplicate_headers /etc/nginx/sites-available/mysite.conf apply"
fi
