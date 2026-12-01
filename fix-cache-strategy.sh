#!/bin/bash

# Script para implementar estratégia de cache inteligente no Nginx
# Resolve problema de cache agressivo de assets

NGINX_CONF="/www/server/panel/vhost/nginx/voceagenda.app.conf"
BACKUP_FILE="${NGINX_CONF}.backup-cache-fix-$(date +%Y%m%d-%H%M%S)"

echo "🔧 Implementando estratégia de cache inteligente..."

# Backup
cp "$NGINX_CONF" "$BACKUP_FILE"
echo "✅ Backup criado: $BACKUP_FILE"

# Criar configuração de cache
cat > /tmp/cache-config.txt << 'EOF'

    # ========================================
    # CACHE STRATEGY - Otimizado para SPA com Vite
    # ========================================
    
    # index.html: SEMPRE buscar nova versão (detecta novos assets)
    location = /index.html {
      proxy_pass http://127.0.0.1:4003;
      proxy_set_header Host $http_host;
      proxy_set_header X-Real-IP $remote_addr;
      proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
      add_header Cache-Control "no-cache, no-store, must-revalidate" always;
      add_header Pragma "no-cache" always;
      add_header Expires "0" always;
    }
    
    # Assets com hash (imutáveis): Cache LONGO (1 ano)
    location ~* ^/assets/.*\.(js|css|woff2?|ttf|eot)$ {
      proxy_pass http://127.0.0.1:4003;
      proxy_set_header Host $http_host;
      add_header Cache-Control "public, max-age=31536000, immutable" always;
      expires 1y;
    }
    
    # Imagens e fontes: Cache MÉDIO (7 dias)
    location ~* \.(svg|png|jpg|jpeg|gif|webp|ico)$ {
      proxy_pass http://127.0.0.1:4003;
      proxy_set_header Host $http_host;
      add_header Cache-Control "public, max-age=604800" always;
      expires 7d;
    }
    
    # Service Worker: SEMPRE buscar nova versão
    location = /sw.js {
      proxy_pass http://127.0.0.1:4003;
      proxy_set_header Host $http_host;
      add_header Cache-Control "no-cache, no-store, must-revalidate" always;
      add_header Service-Worker-Allowed "/" always;
    }
    
    # Manifest PWA: Cache CURTO (1 hora)
    location = /manifest.json {
      proxy_pass http://127.0.0.1:4003;
      proxy_set_header Host $http_host;
      add_header Cache-Control "public, max-age=3600" always;
    }
EOF

# Remover location blocks antigos de cache
sed -i '/location = \/ {/,/}/d' "$NGINX_CONF"
sed -i '/location = \/index.html {/,/}/d' "$NGINX_CONF"

# Adicionar nova configuração antes do location ^~ /
LINE_NUM=$(grep -n "location \^~ / {" "$NGINX_CONF" | head -1 | cut -d: -f1)

if [ -n "$LINE_NUM" ]; then
  # Inserir antes do location ^~ /
  sed -i "${LINE_NUM}r /tmp/cache-config.txt" "$NGINX_CONF"
  echo "✅ Configuração de cache adicionada"
else
  echo "❌ Não foi possível encontrar 'location ^~ /'"
  exit 1
fi

# Limpar arquivo temporário
rm /tmp/cache-config.txt

# Testar configuração
echo ""
echo "🧪 Testando configuração do Nginx..."
if nginx -t; then
  echo ""
  echo "✅ Configuração válida!"
  echo ""
  echo "📋 Para aplicar as mudanças, execute:"
  echo "   nginx -s reload"
  echo ""
  echo "🔄 Para reverter em caso de problema:"
  echo "   cp $BACKUP_FILE $NGINX_CONF"
  echo "   nginx -s reload"
else
  echo ""
  echo "❌ Erro na configuração! Revertendo..."
  cp "$BACKUP_FILE" "$NGINX_CONF"
  exit 1
fi
