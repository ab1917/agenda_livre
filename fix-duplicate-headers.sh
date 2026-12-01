#!/bin/bash

# Script para corrigir headers duplicados
# Adiciona proxy_hide_header para esconder headers da aplicação Node.js

CONFIG_FILE="/www/server/panel/vhost/nginx/voceagenda.app.conf"
BACKUP_FILE="${CONFIG_FILE}.backup-fix-duplicates-$(date +%Y%m%d-%H%M%S)"

echo "========================================="
echo "Corrigindo Headers Duplicados"
echo "========================================="
echo ""

# 1. Criar backup
echo "[1/4] Criando backup..."
sudo cp "$CONFIG_FILE" "$BACKUP_FILE"
echo "✓ Backup: $BACKUP_FILE"
echo ""

# 2. Adicionar proxy_hide_header no bloco location
echo "[2/4] Adicionando proxy_hide_header..."

# Criar arquivo temporário com as diretivas proxy_hide_header
cat > /tmp/proxy_hide_headers.txt << 'EOF'
      
      # Esconder headers da aplicação Node.js para evitar duplicação
      # O Nginx vai adicionar os headers corretos (definidos no bloco server)
      proxy_hide_header X-Frame-Options;
      proxy_hide_header X-XSS-Protection;
      proxy_hide_header Referrer-Policy;
      proxy_hide_header X-Content-Type-Options;
      proxy_hide_header Access-Control-Allow-Origin;
      proxy_hide_header Access-Control-Allow-Methods;
      proxy_hide_header Access-Control-Allow-Headers;
      proxy_hide_header Access-Control-Allow-Credentials;
      
EOF

# Encontrar a linha "proxy_pass http://127.0.0.1:4003;" e inserir após ela
LINE_NUM=$(grep -n "proxy_pass http://127.0.0.1:4003;" "$CONFIG_FILE" | cut -d: -f1)

if [ -z "$LINE_NUM" ]; then
    echo "❌ Erro: Não encontrei a linha 'proxy_pass http://127.0.0.1:4003;'"
    echo "Restaurando backup..."
    sudo cp "$BACKUP_FILE" "$CONFIG_FILE"
    exit 1
fi

INSERT_LINE=$((LINE_NUM + 1))

# Inserir as diretivas
sudo sed -i "${INSERT_LINE}r /tmp/proxy_hide_headers.txt" "$CONFIG_FILE"
rm /tmp/proxy_hide_headers.txt

echo "✓ proxy_hide_header adicionado"
echo ""

# 3. Validar configuração
echo "[3/4] Validando configuração do Nginx..."
if sudo nginx -t 2>&1 | grep -q "successful"; then
    echo "✓ Configuração válida"
    echo ""
    
    # 4. Recarregar Nginx
    echo "[4/4] Recarregando Nginx..."
    sudo systemctl reload nginx
    echo "✓ Nginx recarregado"
    echo ""
    
    echo "========================================="
    echo "✅ Correção aplicada com sucesso!"
    echo "========================================="
    echo ""
    echo "Backup salvo em:"
    echo "$BACKUP_FILE"
    echo ""
    echo "Próximos passos:"
    echo "1. Aguardar 10 segundos"
    echo "2. Validar: ./validate-security-headers.sh https://voceagenda.app"
    echo "3. Reativar Cloudflare (nuvem cinza → laranja)"
    echo ""
else
    echo "❌ Configuração inválida!"
    echo ""
    sudo nginx -t
    echo ""
    echo "Restaurando backup..."
    sudo cp "$BACKUP_FILE" "$CONFIG_FILE"
    echo "✓ Backup restaurado"
    echo ""
    exit 1
fi
