#!/bin/bash

# Script para re-deployar a Edge Function stripe-webhook-fixed

echo "🚀 Re-deployando Edge Function stripe-webhook-fixed..."
echo ""

# Verificar se o Supabase CLI está instalado
if ! command -v supabase &> /dev/null; then
    echo "❌ Supabase CLI não encontrado. Instalando..."
    npm install -g supabase
fi

echo "📡 Fazendo login no Supabase..."
# Fazer login (se necessário)
supabase login

echo "🔗 Linkando projeto..."
# Linkar o projeto
supabase link --project-ref oujlbmfqsgwsxddgualz

echo "📦 Deployando Edge Function..."
# Deploy da função específica
supabase functions deploy stripe-webhook-fixed

if [ $? -eq 0 ]; then
    echo "✅ Edge Function re-deployada com sucesso!"
    echo ""
    echo "🔧 Aguardando alguns segundos para a função ficar disponível..."
    sleep 10
    
    echo "📡 Testando a função..."
    response=$(curl -s -o /dev/null -w "%{http_code}" "https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/stripe-webhook-fixed")
    
    if [ "$response" = "400" ]; then
        echo "✅ Função está funcionando! (400 esperado sem payload)"
        echo "🎯 A configuração verify_jwt = false foi aplicada com sucesso!"
    elif [ "$response" = "401" ]; then
        echo "❌ Ainda retornando 401. A configuração pode não ter sido aplicada."
        echo "💡 Tente executar: supabase functions deploy --no-verify-jwt stripe-webhook-fixed"
    else
        echo "⚠️  Status inesperado: $response"
    fi
else
    echo "❌ Erro ao deployar a função"
    exit 1
fi

echo ""
echo "📋 Próximos passos:"
echo "1. Teste o webhook com um evento real do Stripe"
echo "2. Verifique os logs: supabase functions logs stripe-webhook-fixed"
echo "3. Configure o endpoint no Stripe Dashboard se necessário"