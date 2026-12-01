#!/bin/bash

echo "🚨 MODO DE EMERGÊNCIA: Liberando portas 80 e 443 para TODOS 🚨"
echo "Isso desfaz temporariamente a blindagem para permitir diagnóstico."

ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 80/tcp comment 'Emergencia'
ufw allow 443/tcp comment 'Emergencia'

echo "✅ Portas liberadas para todo mundo."
echo "Tente acessar o site. Se funcionar, o problema é que o Cloudflare não está ativo no DNS (nuvem laranja) ou seu IP não está passando por ele."
