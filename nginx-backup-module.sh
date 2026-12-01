#!/bin/bash

# ========================================
# Módulo de Backup de Configuração Nginx
# ========================================
# 
# Este módulo fornece funções reutilizáveis para:
# - Criar backups de arquivos de configuração com timestamp
# - Calcular e verificar hashes SHA256
# - Restaurar backups
# - Listar backups disponíveis
#
# Uso:
#   source nginx-backup-module.sh
#   create_backup "/etc/nginx/sites-available/mysite.conf"
#   restore_backup "/etc/nginx/sites-available/mysite.conf" "20240101_120000"
#   list_backups "/etc/nginx/sites-available/mysite.conf"

# Diretório padrão para backups
BACKUP_DIR="${BACKUP_DIR:-/etc/nginx/backups}"

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# ========================================
# Função: ensure_backup_directory
# ========================================
# Cria o diretório de backups se não existir
#
# Retorna:
#   0 - Sucesso
#   1 - Falha ao criar diretório
ensure_backup_directory() {
    if [ ! -d "$BACKUP_DIR" ]; then
        echo -e "${BLUE}Criando diretório de backups: $BACKUP_DIR${NC}" >&2
        if ! mkdir -p "$BACKUP_DIR" 2>/dev/null; then
            echo -e "${RED}Erro: Não foi possível criar diretório de backups${NC}" >&2
            return 1
        fi
        chmod 700 "$BACKUP_DIR"
    fi
    return 0
}

# ========================================
# Função: calculate_hash
# ========================================
# Calcula o hash SHA256 de um arquivo
#
# Parâmetros:
#   $1 - Caminho do arquivo
#
# Output:
#   Hash SHA256 (stdout)
#
# Retorna:
#   0 - Sucesso
#   1 - Arquivo não existe ou erro ao calcular hash
calculate_hash() {
    local file="$1"
    
    if [ ! -f "$file" ]; then
        echo -e "${RED}Erro: Arquivo não encontrado: $file${NC}" >&2
        return 1
    fi
    
    local hash
    if command -v sha256sum >/dev/null 2>&1; then
        hash=$(sha256sum "$file" 2>/dev/null | cut -d' ' -f1)
    elif command -v shasum >/dev/null 2>&1; then
        hash=$(shasum -a 256 "$file" 2>/dev/null | cut -d' ' -f1)
    else
        echo -e "${RED}Erro: sha256sum ou shasum não encontrado${NC}" >&2
        return 1
    fi
    
    if [ -z "$hash" ]; then
        echo -e "${RED}Erro: Falha ao calcular hash${NC}" >&2
        return 1
    fi
    
    echo "$hash"
    return 0
}

# ========================================
# Função: create_backup
# ========================================
# Cria backup de um arquivo de configuração com timestamp
#
# Parâmetros:
#   $1 - Caminho do arquivo original
#
# Output:
#   Mensagens de status (stdout/stderr)
#   Caminho do backup criado (stdout na última linha)
#
# Retorna:
#   0 - Sucesso
#   1 - Falha
create_backup() {
    local original_file="$1"
    
    if [ -z "$original_file" ]; then
        echo -e "${RED}Erro: Caminho do arquivo não fornecido${NC}" >&2
        return 1
    fi
    
    if [ ! -f "$original_file" ]; then
        echo -e "${RED}Erro: Arquivo não encontrado: $original_file${NC}" >&2
        return 1
    fi
    
    # Garantir que diretório de backup existe
    if ! ensure_backup_directory; then
        return 1
    fi
    
    # Gerar timestamp
    local timestamp
    timestamp=$(date +%Y%m%d_%H%M%S)
    
    # Gerar nome do backup
    local filename
    filename=$(basename "$original_file")
    local backup_file="${BACKUP_DIR}/${filename}.backup.${timestamp}"
    
    # Copiar arquivo
    echo -e "${BLUE}Criando backup: $backup_file${NC}" >&2
    if ! cp -p "$original_file" "$backup_file" 2>/dev/null; then
        echo -e "${RED}Erro: Falha ao copiar arquivo para backup${NC}" >&2
        return 1
    fi
    
    # Calcular hash do original
    local original_hash
    if ! original_hash=$(calculate_hash "$original_file"); then
        echo -e "${YELLOW}Aviso: Não foi possível calcular hash do arquivo original${NC}" >&2
    fi
    
    # Calcular hash do backup
    local backup_hash
    if ! backup_hash=$(calculate_hash "$backup_file"); then
        echo -e "${YELLOW}Aviso: Não foi possível calcular hash do backup${NC}" >&2
    fi
    
    # Verificar integridade
    if [ -n "$original_hash" ] && [ -n "$backup_hash" ]; then
        if [ "$original_hash" != "$backup_hash" ]; then
            echo -e "${RED}Erro: Hash do backup não corresponde ao original!${NC}" >&2
            echo -e "${RED}Original: $original_hash${NC}" >&2
            echo -e "${RED}Backup:   $backup_hash${NC}" >&2
            rm -f "$backup_file"
            return 1
        fi
        echo -e "${GREEN}✓ Integridade verificada (SHA256: ${original_hash:0:16}...)${NC}" >&2
    fi
    
    # Salvar metadados
    local metadata_file="${backup_file}.meta"
    cat > "$metadata_file" << EOF
original_path=$original_file
backup_path=$backup_file
timestamp=$timestamp
sha256=$original_hash
created_at=$(date -Iseconds)
EOF
    
    echo -e "${GREEN}✓ Backup criado com sucesso${NC}" >&2
    echo "$backup_file"
    return 0
}

# ========================================
# Função: restore_backup
# ========================================
# Restaura um backup para o arquivo original
#
# Parâmetros:
#   $1 - Caminho do arquivo original
#   $2 - Timestamp do backup (opcional, usa o mais recente se não fornecido)
#
# Retorna:
#   0 - Sucesso
#   1 - Falha
restore_backup() {
    local original_file="$1"
    local timestamp="$2"
    
    if [ -z "$original_file" ]; then
        echo -e "${RED}Erro: Caminho do arquivo não fornecido${NC}" >&2
        return 1
    fi
    
    local filename
    filename=$(basename "$original_file")
    
    # Se timestamp não fornecido, usar o backup mais recente
    if [ -z "$timestamp" ]; then
        local latest_backup
        latest_backup=$(find "${BACKUP_DIR}" -name "${filename}.backup.*" -type f 2>/dev/null | grep -v '\.meta$' | sort -r | head -n1)
        
        if [ -z "$latest_backup" ]; then
            echo -e "${RED}Erro: Nenhum backup encontrado para $filename${NC}" >&2
            return 1
        fi
        
        echo -e "${YELLOW}Usando backup mais recente: $(basename "$latest_backup")${NC}"
        backup_file="$latest_backup"
    else
        backup_file="${BACKUP_DIR}/${filename}.backup.${timestamp}"
    fi
    
    if [ ! -f "$backup_file" ]; then
        echo -e "${RED}Erro: Backup não encontrado: $backup_file${NC}" >&2
        return 1
    fi
    
    # Verificar hash do backup antes de restaurar
    local metadata_file="${backup_file}.meta"
    if [ -f "$metadata_file" ]; then
        local stored_hash
        stored_hash=$(grep "^sha256=" "$metadata_file" | cut -d= -f2)
        
        if [ -n "$stored_hash" ]; then
            local current_hash
            if current_hash=$(calculate_hash "$backup_file"); then
                if [ "$stored_hash" != "$current_hash" ]; then
                    echo -e "${RED}Erro: Hash do backup foi alterado!${NC}" >&2
                    echo -e "${RED}Esperado: $stored_hash${NC}" >&2
                    echo -e "${RED}Atual:    $current_hash${NC}" >&2
                    echo -e "${RED}O backup pode estar corrompido. Restauração abortada.${NC}" >&2
                    return 1
                fi
                echo -e "${GREEN}✓ Integridade do backup verificada${NC}"
            fi
        fi
    fi
    
    # Fazer backup do arquivo atual antes de restaurar (backup do backup!)
    if [ -f "$original_file" ]; then
        echo -e "${BLUE}Criando backup de segurança do arquivo atual...${NC}"
        local safety_backup="${original_file}.before-restore.$(date +%Y%m%d_%H%M%S)"
        if ! cp -p "$original_file" "$safety_backup" 2>/dev/null; then
            echo -e "${YELLOW}Aviso: Não foi possível criar backup de segurança${NC}" >&2
        else
            echo -e "${GREEN}✓ Backup de segurança criado: $safety_backup${NC}"
        fi
    fi
    
    # Restaurar backup
    echo -e "${BLUE}Restaurando backup: $backup_file${NC}"
    if ! cp -p "$backup_file" "$original_file" 2>/dev/null; then
        echo -e "${RED}Erro: Falha ao restaurar backup${NC}" >&2
        return 1
    fi
    
    echo -e "${GREEN}✓ Backup restaurado com sucesso${NC}"
    return 0
}

# ========================================
# Função: list_backups
# ========================================
# Lista todos os backups disponíveis para um arquivo
#
# Parâmetros:
#   $1 - Caminho do arquivo original (opcional)
#
# Output:
#   Lista formatada de backups (stdout)
#
# Retorna:
#   0 - Sucesso
#   1 - Nenhum backup encontrado
list_backups() {
    local original_file="$1"
    
    if [ ! -d "$BACKUP_DIR" ]; then
        echo -e "${YELLOW}Nenhum backup encontrado (diretório não existe)${NC}"
        return 1
    fi
    
    local pattern="*.backup.*"
    if [ -n "$original_file" ]; then
        local filename
        filename=$(basename "$original_file")
        pattern="${filename}.backup.*"
    fi
    
    local backups
    backups=$(find "${BACKUP_DIR}" -name "${pattern}" -type f 2>/dev/null | grep -v '\.meta$' | sort -r)
    
    if [ -z "$backups" ]; then
        echo -e "${YELLOW}Nenhum backup encontrado${NC}"
        return 1
    fi
    
    echo -e "${BLUE}Backups disponíveis:${NC}"
    echo ""
    
    local count=0
    while IFS= read -r backup; do
        count=$((count + 1))
        local backup_name
        backup_name=$(basename "$backup")
        
        # Extrair timestamp do nome do arquivo
        local timestamp
        timestamp=$(echo "$backup_name" | grep -oE '[0-9]{8}_[0-9]{6}')
        
        # Formatar timestamp para exibição
        local display_date=""
        if [ -n "$timestamp" ]; then
            local year="${timestamp:0:4}"
            local month="${timestamp:4:2}"
            local day="${timestamp:6:2}"
            local hour="${timestamp:9:2}"
            local minute="${timestamp:11:2}"
            local second="${timestamp:13:2}"
            display_date="${day}/${month}/${year} ${hour}:${minute}:${second}"
        fi
        
        # Obter tamanho do arquivo
        local size
        size=$(du -h "$backup" 2>/dev/null | cut -f1)
        
        # Ler metadados se disponível
        local metadata_file="${backup}.meta"
        local hash_display=""
        if [ -f "$metadata_file" ]; then
            local stored_hash
            stored_hash=$(grep "^sha256=" "$metadata_file" | cut -d= -f2)
            if [ -n "$stored_hash" ]; then
                hash_display=" (SHA256: ${stored_hash:0:16}...)"
            fi
        fi
        
        echo -e "${GREEN}[$count]${NC} $backup_name"
        echo -e "    Data: $display_date"
        echo -e "    Tamanho: $size$hash_display"
        echo -e "    Caminho: $backup"
        echo ""
    done <<< "$backups"
    
    echo -e "${BLUE}Total: $count backup(s)${NC}"
    return 0
}

# ========================================
# Função: cleanup_old_backups
# ========================================
# Remove backups antigos, mantendo apenas os N mais recentes
#
# Parâmetros:
#   $1 - Caminho do arquivo original
#   $2 - Número de backups a manter (padrão: 5)
#
# Retorna:
#   0 - Sucesso
#   1 - Falha
cleanup_old_backups() {
    local original_file="$1"
    local keep_count="${2:-5}"
    
    if [ -z "$original_file" ]; then
        echo -e "${RED}Erro: Caminho do arquivo não fornecido${NC}" >&2
        return 1
    fi
    
    local filename
    filename=$(basename "$original_file")
    
    local backups
    backups=$(find "${BACKUP_DIR}" -name "${filename}.backup.*" -type f 2>/dev/null | grep -v '\.meta$' | sort -r)
    
    if [ -z "$backups" ]; then
        echo -e "${YELLOW}Nenhum backup encontrado para limpar${NC}"
        return 0
    fi
    
    local total_count
    total_count=$(echo "$backups" | wc -l)
    
    if [ "$total_count" -le "$keep_count" ]; then
        echo -e "${GREEN}✓ Apenas $total_count backup(s) encontrado(s), nenhuma limpeza necessária${NC}"
        return 0
    fi
    
    local to_remove
    to_remove=$(echo "$backups" | tail -n +$((keep_count + 1)))
    
    local removed_count=0
    while IFS= read -r backup; do
        echo -e "${YELLOW}Removendo backup antigo: $(basename "$backup")${NC}"
        rm -f "$backup" "${backup}.meta" 2>/dev/null
        removed_count=$((removed_count + 1))
    done <<< "$to_remove"
    
    echo -e "${GREEN}✓ $removed_count backup(s) antigo(s) removido(s), mantendo os $keep_count mais recentes${NC}"
    return 0
}

# ========================================
# Função: verify_backup_integrity
# ========================================
# Verifica a integridade de um backup comparando com hash armazenado
#
# Parâmetros:
#   $1 - Caminho do arquivo de backup
#
# Retorna:
#   0 - Integridade OK
#   1 - Integridade comprometida ou erro
verify_backup_integrity() {
    local backup_file="$1"
    
    if [ -z "$backup_file" ]; then
        echo -e "${RED}Erro: Caminho do backup não fornecido${NC}" >&2
        return 1
    fi
    
    if [ ! -f "$backup_file" ]; then
        echo -e "${RED}Erro: Backup não encontrado: $backup_file${NC}" >&2
        return 1
    fi
    
    local metadata_file="${backup_file}.meta"
    if [ ! -f "$metadata_file" ]; then
        echo -e "${YELLOW}Aviso: Arquivo de metadados não encontrado${NC}" >&2
        echo -e "${YELLOW}Não é possível verificar integridade${NC}" >&2
        return 1
    fi
    
    local stored_hash
    stored_hash=$(grep "^sha256=" "$metadata_file" | cut -d= -f2)
    
    if [ -z "$stored_hash" ]; then
        echo -e "${YELLOW}Aviso: Hash não encontrado nos metadados${NC}" >&2
        return 1
    fi
    
    local current_hash
    if ! current_hash=$(calculate_hash "$backup_file"); then
        return 1
    fi
    
    if [ "$stored_hash" != "$current_hash" ]; then
        echo -e "${RED}✗ Integridade comprometida!${NC}"
        echo -e "${RED}Esperado: $stored_hash${NC}"
        echo -e "${RED}Atual:    $current_hash${NC}"
        return 1
    fi
    
    echo -e "${GREEN}✓ Integridade verificada (SHA256: ${stored_hash:0:16}...)${NC}"
    return 0
}

# Se o script for executado diretamente (não sourced), mostrar ajuda
if [ "${BASH_SOURCE[0]}" = "${0}" ]; then
    echo "Módulo de Backup de Configuração Nginx"
    echo ""
    echo "Este é um módulo de funções. Use 'source' para importar:"
    echo "  source nginx-backup-module.sh"
    echo ""
    echo "Funções disponíveis:"
    echo "  - ensure_backup_directory"
    echo "  - calculate_hash <arquivo>"
    echo "  - create_backup <arquivo>"
    echo "  - restore_backup <arquivo> [timestamp]"
    echo "  - list_backups [arquivo]"
    echo "  - cleanup_old_backups <arquivo> [quantidade]"
    echo "  - verify_backup_integrity <backup>"
    echo ""
    echo "Exemplo:"
    echo "  create_backup /etc/nginx/sites-available/mysite.conf"
    echo "  list_backups /etc/nginx/sites-available/mysite.conf"
    echo "  restore_backup /etc/nginx/sites-available/mysite.conf"
fi
