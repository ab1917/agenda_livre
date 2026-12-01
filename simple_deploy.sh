#!/bin/bash

# Script simplificado para deployar a Edge Function

echo "🚀 Deployando Edge Function stripe-webhook-fixed..."
echo ""

# Verificar se existe supabase no diretório atual
if [ -f "./supabase" ]; then
    echo "📦 Usando Supabase CLI local..."
    SUPABASE_CMD="./supabase"
    chmod +x ./supabase
elif command -v supabase &> /dev/null; then
    echo "📦 Usando Supabase CLI do sistema..."
    SUPABASE_CMD="supabase"
else
    echo "❌ Supabase CLI não encontrado"
    echo "💡 Instalação manual necessária:"
    echo "   curl -fsSL https://github.com/supabase/cli/releases/latest/download/supabase_linux_amd64.tar.gz | tar -xz"
    echo "   sudo mv supabase /usr/local/bin/"
    exit 1
fi

echo "🔑 Verificando autenticação..."

# Tentar listar projetos para verificar auth
if $SUPABASE_CMD projects list &> /dev/null; then
    echo "✅ Autenticado no Supabase"
else
    echo "🔐 Fazendo login..."
    $SUPABASE_CMD login
fi

echo "🔗 Linkando projeto..."

# Link do projeto
if [ -f ".supabase/config.toml" ]; then
    echo "✅ Projeto já linkado"
else
    $SUPABASE_CMD link --project-ref oujlbmfqsgwsxddgualz
fi

echo "📦 Fazendo deploy da função..."

# Deploy da função
$SUPABASE_CMD functions deploy stripe-webhook-fixed

if [ $? -eq 0 ]; then
    echo "✅ Deploy realizado com sucesso!"
    
    echo "⏳ Aguardando função ficar disponível..."
    sleep 10
    
    echo "🧪 Testando função..."
    response=$(curl -s -o /dev/null -w "%{http_code}" "https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/stripe-webhook-fixed")
    
    echo "Status HTTP: $response"
    
    case $response in
        "400")
            echo "✅ Função funcionando! (400 esperado sem payload)"
            echo "✅ Correção do Deno aplicada com sucesso!"
            ;;
        "401")
            echo "⚠️  Ainda retornando 401. Configuração pode não ter sido aplicada."
            echo "💡 Verifique se verify_jwt = false está no config.toml"
            ;;
        "500")
            echo "❌ Erro interno. Verificando logs..."
            $SUPABASE_CMD functions logs stripe-webhook-fixed --limit 5
            ;;
        *)
            echo "⚠️  Status inesperado: $response"
            ;;
    esac
else
    echo "❌ Erro no deploy"
    exit 1
fi

echo ""
echo "🎯 Processo concluído!"
echo "📋 Para testar completamente:"
echo "   ./test_checkout_complete.sh"
echo "   ./test_production_webhook.sh"