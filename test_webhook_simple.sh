#!/bin/bash

# Configurações
WEBHOOK_URL="https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/stripe-webhook-fixed"
WEBHOOK_SECRET="whsec_zKqlVjl87jhX0JmqRCxiSn3Sf4tuUroV"
ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18"

echo "🎯 Testando Webhook Stripe - payment_intent.succeeded"
echo "============================================================"

# Payload simples
PAYLOAD='{"id":"evt_test_webhook","object":"event","type":"payment_intent.succeeded","data":{"object":{"id":"pi_test","object":"payment_intent","amount":2000,"currency":"brl","status":"succeeded","metadata":{"user_id":"test_user_123","plan_type":"pro"}}}}'

echo "📝 Payload do evento:"
echo "$PAYLOAD"
echo ""

# Criar timestamp e assinatura
TIMESTAMP=$(date +%s)
SIGNED_PAYLOAD="${TIMESTAMP}.${PAYLOAD}"
SIGNATURE=$(echo -n "$SIGNED_PAYLOAD" | openssl dgst -sha256 -hmac "$WEBHOOK_SECRET" -hex | cut -d' ' -f2)
STRIPE_SIGNATURE="t=${TIMESTAMP},v1=${SIGNATURE}"

echo "🔐 Assinatura gerada: $STRIPE_SIGNATURE"
echo ""

echo "🚀 Enviando evento para o webhook..."
echo ""

# Fazer requisição
RESPONSE=$(curl -s -w "\n%{http_code}" \
  -X POST \
  -H "Content-Type: application/json" \
  -H "Stripe-Signature: $STRIPE_SIGNATURE" \
  -H "Authorization: Bearer $ANON_KEY" \
  --data-raw "$PAYLOAD" \
  "$WEBHOOK_URL")

# Separar resposta e código HTTP
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
RESPONSE_BODY=$(echo "$RESPONSE" | head -n -1)

echo "📡 Código HTTP: $HTTP_CODE"
echo "✅ Resposta do webhook:"
echo "$RESPONSE_BODY"
echo ""

if [ "$HTTP_CODE" = "200" ]; then
    echo "🎉 Webhook processado com sucesso!"
else
    echo "⚠️  Erro no webhook (HTTP $HTTP_CODE)"
fi

echo ""
echo "📊 Próximos passos:"
echo "1. Verificar logs da Edge Function no Supabase Dashboard"
echo "2. Consultar tabela webhook_events no banco de dados"
echo "3. Verificar se o usuário foi atualizado corretamente"