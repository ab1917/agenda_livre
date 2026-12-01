#!/bin/bash

# Script para testar se a correção do erro do Deno foi aplicada

echo "🔧 Testando correção do erro do Deno na Edge Function stripe-webhook-fixed..."
echo ""

# URL da Edge Function
FUNCTION_URL="https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/stripe-webhook-fixed"

# Teste 1: Verificar se a função responde
echo "📡 Teste 1: Verificando se a função responde..."
response=$(curl -s -o /dev/null -w "%{http_code}" "$FUNCTION_URL")
echo "Status HTTP: $response"

if [ "$response" = "400" ] || [ "$response" = "401" ]; then
    echo "✅ Função está respondendo (esperado 400/401 sem assinatura)"
else
    echo "❌ Função não está respondendo corretamente"
    exit 1
fi

echo ""

# Teste 2: Testar com payload simples para verificar se não há erro de runtime
echo "📡 Teste 2: Testando com payload simples..."

# Payload de teste simples
test_payload='{"type":"test","data":{"object":{}}}'

# Gerar assinatura de teste (não será válida, mas testará o runtime)
timestamp=$(date +%s)
signature="t=$timestamp,v1=test_signature"

response=$(curl -s -w "\nHTTP_CODE:%{http_code}" \
  -X POST \
  -H "Content-Type: application/json" \
  -H "stripe-signature: $signature" \
  -d "$test_payload" \
  "$FUNCTION_URL")

http_code=$(echo "$response" | grep "HTTP_CODE:" | cut -d: -f2)
body=$(echo "$response" | grep -v "HTTP_CODE:")

echo "Status HTTP: $http_code"
echo "Resposta: $body"

if [ "$http_code" = "400" ]; then
    echo "✅ Função processou a requisição sem erro de runtime"
    echo "✅ Erro 400 esperado devido à assinatura inválida"
else
    echo "❌ Possível erro de runtime ainda presente"
    echo "Resposta completa: $response"
fi

echo ""
echo "🎯 Teste concluído!"
echo "Se não houve erros de runtime do Deno, a correção foi bem-sucedida."
echo "Para testar completamente, execute um webhook real do Stripe."