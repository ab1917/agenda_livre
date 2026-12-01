#!/bin/bash

# ========================================
# Script de Teste do Módulo de Backup
# ========================================
# 
# Este script demonstra o uso do módulo de backup
# e pode ser usado para testes básicos

set -e

# Importar módulo de backup
source ./nginx-backup-module.sh

# Cores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}Teste do Módulo de Backup${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Criar arquivo de teste
TEST_FILE="/tmp/test-nginx-config.conf"
BACKUP_DIR="/tmp/nginx-backups-test"

echo -e "${YELLOW}1. Criando arquivo de teste...${NC}"
cat > "$TEST_FILE" << 'EOF'
server {
    listen 80;
    server_name example.com;
    
    location / {
        proxy_pass http://localhost:3000;
    }
}
EOF
echo -e "${GREEN}✓ Arquivo criado: $TEST_FILE${NC}"
echo ""

# Testar criação de backup
echo -e "${YELLOW}2. Testando create_backup...${NC}"
backup_path=$(create_backup "$TEST_FILE")
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Backup criado com sucesso${NC}"
    echo -e "   Caminho: $backup_path"
else
    echo -e "${RED}✗ Falha ao criar backup${NC}"
    exit 1
fi
echo ""

# Aguardar 1 segundo para garantir timestamp diferente
sleep 1

# Criar segundo backup
echo -e "${YELLOW}3. Criando segundo backup...${NC}"
backup_path2=$(create_backup "$TEST_FILE")
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Segundo backup criado${NC}"
else
    echo -e "${RED}✗ Falha ao criar segundo backup${NC}"
    exit 1
fi
echo ""

# Listar backups
echo -e "${YELLOW}4. Testando list_backups...${NC}"
list_backups "$TEST_FILE"
echo ""

# Modificar arquivo original
echo -e "${YELLOW}5. Modificando arquivo original...${NC}"
echo "# Modificação de teste" >> "$TEST_FILE"
echo -e "${GREEN}✓ Arquivo modificado${NC}"
echo ""

# Verificar integridade do backup
echo -e "${YELLOW}6. Testando verify_backup_integrity...${NC}"
verify_backup_integrity "$backup_path"
echo ""

# Restaurar backup
echo -e "${YELLOW}7. Testando restore_backup...${NC}"
restore_backup "$TEST_FILE"
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Backup restaurado com sucesso${NC}"
else
    echo -e "${RED}✗ Falha ao restaurar backup${NC}"
    exit 1
fi
echo ""

# Verificar que arquivo foi restaurado
echo -e "${YELLOW}8. Verificando conteúdo restaurado...${NC}"
if grep -q "# Modificação de teste" "$TEST_FILE"; then
    echo -e "${RED}✗ Arquivo não foi restaurado corretamente${NC}"
    exit 1
else
    echo -e "${GREEN}✓ Arquivo restaurado corretamente (modificação removida)${NC}"
fi
echo ""

# Testar cleanup
echo -e "${YELLOW}9. Testando cleanup_old_backups (manter apenas 1)...${NC}"
cleanup_old_backups "$TEST_FILE" 1
echo ""

# Listar backups após cleanup
echo -e "${YELLOW}10. Listando backups após cleanup...${NC}"
list_backups "$TEST_FILE"
echo ""

# Limpar arquivos de teste
echo -e "${YELLOW}11. Limpando arquivos de teste...${NC}"
rm -f "$TEST_FILE"
rm -rf "$BACKUP_DIR"
echo -e "${GREEN}✓ Arquivos de teste removidos${NC}"
echo ""

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}Todos os testes passaram com sucesso!${NC}"
echo -e "${GREEN}========================================${NC}"
