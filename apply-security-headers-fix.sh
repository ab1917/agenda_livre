#!/bin/bash

# Script para aplicar correções de security headers
# Remove headers duplicados e adiciona bloco consolidado

CONFIG_FILE="/www/server/panel/vhost/nginx/voceagenda.app.conf"
BACKUP_FILE="${CONFIG_FILE}.backup-before-fix-$(date +%Y%m%d-%H%M%S)"

echo "========================================="
echo "Aplicando Correções de Security Headers"
echo "========================================="
echo ""

# 1. Criar backup
echo "[1/5] Criando backup..."
sudo cp "$CONFIG_FILE" "$BACKUP_FILE"
echo "✓ Backup: $BACKUP_FILE"
echo ""

# 2. Remover headers duplicados
echo "[2/5] Removendo headers duplicados..."
sudo sed -i '/add_header X-Frame-Options/d' "$CONFIG_FILE"
sudo sed -i '/add_header Content-Security-Policy/d' "$CONFIG_FILE"
sudo sed -i '/add_header Permissions-Policy/d' "$CONFIG_FILE"
sudo sed -i '/add_header Strict-Transport-Security/d' "$CONFIG_FILE"
sudo sed -i '/add_header X-Content-Type-Options/d' "$CONFIG_FILE"
sudo sed -i '/add_header X-XSS-Protection/d' "$CONFIG_FILE"
sudo sed -i '/add_header Referrer-Policy/d' "$CONFIG_FILE"
sudo sed -i '/add_header Access-Control-Allow-Origin/d' "$CONFIG_FILE"
sudo sed -i '/add_header Access-Control-Allow-Methods/d' "$CONFIG_FILE"
sudo sed -i '/add_header Access-Control-Allow-Headers/d' "$CONFIG_FILE"
sudo sed -i '/add_header Access-Control-Allow-Credentials/d' "$CONFIG_FILE"
echo "✓ Headers duplicados removidos"
echo ""

# 3. Adicionar novo bloco consolidado
echo "[3/5] Adicionando bloco consolidado de security headers..."

# Encontrar linha após "listen 443 quic;"
LINE_NUM=$(grep -n "listen 443 quic;" "$CONFIG_FILE" | cut -d: -f1)
INSERT_LINE=$((LINE_NUM + 1))

# Criar arquivo temporário com o novo bloco
cat > /tmp/security_headers_block.txt << 'EOF'

    # ========================================
    # SECURITY HEADERS (Consolidated)
    # ========================================
    
    # Content Security Policy (Compatible Mode)
    add_header Content-Security-Policy "default-src 'self'; connect-src 'self' https://api.supabase.co https://*.supabase.co https://*.stripe.com https://checkout.stripe.com https://js.stripe.com https://hooks.stripe.com https://api.mercadopago.com https://*.mercadopago.com wss://voceagenda.app:*; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.stripe.com https://js.stripe.com https://checkout.stripe.com; script-src-elem 'self' 'unsafe-inline' 'unsafe-eval' https://*.stripe.com https://js.stripe.com https://checkout.stripe.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: https://* https://*.stripe.com; frame-src 'self' https://*.stripe.com https://checkout.stripe.com https://hooks.stripe.com; worker-src 'self' blob: https://m.stripe.network;" always;
    
    # Permissions Policy
    add_header Permissions-Policy "geolocation=(), microphone=(), camera=(), payment=(self)" always;
    
    # HTTP Strict Transport Security
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    
    # X-Frame-Options
    add_header X-Frame-Options "SAMEORIGIN" always;
    
    # X-Content-Type-Options
    add_header X-Content-Type-Options "nosniff" always;
    
    # X-XSS-Protection
    add_header X-XSS-Protection "1; mode=block" always;
    
    # Referrer Policy
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    
    # ========================================
EOF

# Inserir o bloco
sudo sed -i "${INSERT_LINE}r /tmp/security_headers_block.txt" "$CONFIG_FILE"
rm /tmp/security_headers_block.txt

echo "✓ Bloco consolidado adicionado"
echo ""

# 4. Validar configuração
echo "[4/5] Validando configuração do Nginx..."
if sudo nginx -t 2>&1 | grep -q "successful"; then
    echo "✓ Configuração válida"
    echo ""
    
    # 5. Recarregar Nginx
    echo "[5/5] Recarregando Nginx..."
    sudo systemctl reload nginx
    echo "✓ Nginx recarregado"
    echo ""
    
    echo "========================================="
    echo "✅ Correções aplicadas com sucesso!"
    echo "========================================="
    echo ""
    echo "Backup salvo em:"
    echo "$BACKUP_FILE"
    echo ""
    echo "Próximos passos:"
    echo "1. Validar headers: ./validate-security-headers.sh https://voceagenda.app"
    echo "2. Testar site: https://voceagenda.app"
    echo "3. Verificar console do navegador (F12)"
    echo ""
else
    echo "❌ Configuração inválida!"
    echo ""
    echo "Restaurando backup..."
    sudo cp "$BACKUP_FILE" "$CONFIG_FILE"
    echo "✓ Backup restaurado"
    echo ""
    exit 1
fi
