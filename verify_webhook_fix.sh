#!/bin/bash

# Script para verificar se a correção do webhook foi aplicada
WEBHOOK_URL="https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/stripe-webhook-fixed"

echo "🔍 Verificando status da correção do webhook..."
echo "📍 URL: $WEBHOOK_URL"
echo ""

# Teste 1: Verificar se a função existe
echo "📡 Teste 1: Verificando se a função existe..."
RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" \
  -X GET \
  "$WEBHOOK_URL")

HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE:" | cut -d: -f2)
RESPONSE_BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE:/d')

if [ "$HTTP_CODE" = "404" ]; then
    echo "❌ Função não encontrada (404)"
    echo "💡 A função precisa ser deployada primeiro"
    echo ""
    echo "🚀 Próximos passos:"
    echo "1. Acesse: https://supabase.com/dashboard/project/oujlbmfqsgwsxddgualz/functions"
    echo "2. Deploy a função stripe-webhook-fixed"
    echo "3. Execute este script novamente"
    exit 1
elif [ "$HTTP_CODE" = "405" ]; then
    echo "✅ Função existe (405 - Method Not Allowed é esperado para GET)"
else
    echo "⚠️  Resposta inesperada: $HTTP_CODE"
    echo "📄 Resposta: $RESPONSE_BODY"
fi

echo ""

# Teste 2: Verificar se ainda exige autenticação
echo "🔐 Teste 2: Verificando configuração de autenticação..."
RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" \
  -X POST \
  -H "Content-Type: application/json" \
  --data-raw '{"test": "payload"}' \
  "$WEBHOOK_URL")

HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE:" | cut -d: -f2)
RESPONSE_BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE:/d')

if [ "$HTTP_CODE" = "401" ] && echo "$RESPONSE_BODY" | grep -q "Missing authorization header"; then
    echo "❌ Ainda exige autenticação (401)"
    echo "💡 A função precisa ser re-deployada com a nova configuração"
    echo ""
    echo "🔧 Configuração necessária em supabase/config.toml:"
    echo "[functions.stripe-webhook-fixed]"
    echo "verify_jwt = false"
    echo ""
    echo "🚀 Próximos passos:"
    echo "1. Verificar se a configuração está no arquivo config.toml"
    echo "2. Re-deploy a função no dashboard do Supabase"
    echo "3. Execute este script novamente"
    exit 1
elif [ "$HTTP_CODE" = "400" ] && echo "$RESPONSE_BODY" | grep -q "Assinatura não encontrada"; then
    echo "✅ Não exige mais autenticação JWT!"
    echo "✅ Agora exige apenas assinatura do Stripe (comportamento correto)"
else
    echo "⚠️  Resposta inesperada: $HTTP_CODE"
    echo "📄 Resposta: $RESPONSE_BODY"
fi

echo ""

# Teste 3: Teste com assinatura válida
echo "🧪 Teste 3: Testando com assinatura do Stripe..."

WEBHOOK_SECRET="whsec_zKqlVjl87jhX0JmqRCxiSn3Sf4tuUroV"
PAYLOAD='{"id":"evt_test","object":"event","type":"test.stripe","data":{"object":{}}}'
TIMESTAMP=$(date +%s)
SIGNATURE_PAYLOAD="${TIMESTAMP}.${PAYLOAD}"
SIGNATURE=$(echo -n "$SIGNATURE_PAYLOAD" | openssl dgst -sha256 -hmac "$WEBHOOK_SECRET" -binary | xxd -p -c 256)
STRIPE_SIGNATURE="t=${TIMESTAMP},v1=${SIGNATURE}"

RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" \
  -X POST \
  -H "Content-Type: application/json" \
  -H "Stripe-Signature: $STRIPE_SIGNATURE" \
  --data-raw "$PAYLOAD" \
  "$WEBHOOK_URL")

HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE:" | cut -d: -f2)
RESPONSE_BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE:/d')

echo "📊 Código HTTP: $HTTP_CODE"
echo "📄 Resposta: $RESPONSE_BODY"

if [ "$HTTP_CODE" = "200" ] && echo "$RESPONSE_BODY" | grep -q '"received":true'; then
    echo ""
    echo "🎉 SUCESSO! Webhook funcionando corretamente!"
    echo "✅ Configuração aplicada com sucesso"
    echo "✅ Função aceita webhooks do Stripe"
    echo "✅ Assinatura sendo verificada corretamente"
    echo ""
    echo "📋 Próximos passos:"
    echo "1. Configurar webhook no Stripe Dashboard"
    echo "2. Testar com eventos reais"
    echo "3. Monitorar logs e tabela webhook_events"
elif [ "$HTTP_CODE" = "401" ]; then
    echo ""
    echo "❌ FALHA! Ainda retornando 401"
    echo "💡 A função ainda não foi re-deployada com a nova configuração"
else
    echo ""
    echo "⚠️  Resultado inesperado"
    echo "🔍 Verificar logs da Edge Function para mais detalhes"
fi

echo ""
echo "🔗 Links úteis:"
echo "• Dashboard: https://supabase.com/dashboard/project/oujlbmfqsgwsxddgualz/functions"
echo "• Logs: Verificar logs da função stripe-webhook-fixed"
echo "• Documentação: ./STRIPE_WEBHOOK_401_SOLUTION.md"