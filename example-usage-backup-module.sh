#!/bin/bash

# ========================================
# Exemplo de Uso do Módulo de Backup
# ========================================
# 
# Este script demonstra como usar o módulo de backup
# em um script de configuração real do Nginx

set -e

# Importar módulo de backup
source ./nginx-backup-module.sh

# Configurar diretório de backups (opcional, padrão é /etc/nginx/backups)
export BACKUP_DIR="/etc/nginx/backups"

# Arquivo de configuração do Nginx
NGINX_CONFIG="/etc/nginx/sites-available/voceagenda.app.conf"

echo "========================================="
echo "Exemplo: Modificar Configuração do Nginx"
echo "========================================="
echo ""

# Verificar se arquivo existe
if [ ! -f "$NGINX_CONFIG" ]; then
    echo "Erro: Arquivo de configuração não encontrado: $NGINX_CONFIG"
    exit 1
fi

# 1. Criar backup antes de modificar
echo "1. Criando backup da configuração atual..."
backup_path=$(create_backup "$NGINX_CONFIG")
if [ $? -ne 0 ]; then
    echo "Erro: Falha ao criar backup"
    exit 1
fi
echo "   Backup salvo em: $backup_path"
echo ""

# 2. Modificar configuração (exemplo)
echo "2. Modificando configuração..."
# Aqui você faria as modificações reais
# Por exemplo: adicionar security headers, remover duplicatas, etc.
echo "   (Simulando modificações...)"
echo ""

# 3. Validar configuração do Nginx
echo "3. Validando configuração do Nginx..."
if nginx -t 2>&1 | grep -q "successful"; then
    echo "   ✓ Configuração válida"
else
    echo "   ✗ Configuração inválida!"
    echo ""
    echo "4. Restaurando backup..."
    restore_backup "$NGINX_CONFIG"
    echo ""
    echo "Rollback concluído. Configuração original restaurada."
    exit 1
fi
echo ""

# 4. Aplicar mudanças (reload)
echo "4. Aplicando mudanças (reload do Nginx)..."
if systemctl reload nginx 2>/dev/null; then
    echo "   ✓ Nginx recarregado com sucesso"
else
    echo "   ✗ Falha ao recarregar Nginx!"
    echo ""
    echo "5. Restaurando backup..."
    restore_backup "$NGINX_CONFIG"
    systemctl reload nginx
    echo ""
    echo "Rollback concluído. Configuração original restaurada."
    exit 1
fi
echo ""

# 5. Listar backups disponíveis
echo "5. Backups disponíveis:"
list_backups "$NGINX_CONFIG"
echo ""

# 6. Limpar backups antigos (manter apenas os 5 mais recentes)
echo "6. Limpando backups antigos..."
cleanup_old_backups "$NGINX_CONFIG" 5
echo ""

echo "========================================="
echo "Configuração aplicada com sucesso!"
echo "========================================="
echo ""
echo "Para restaurar um backup específico:"
echo "  restore_backup \"$NGINX_CONFIG\" \"TIMESTAMP\""
echo ""
echo "Para listar todos os backups:"
echo "  list_backups \"$NGINX_CONFIG\""
