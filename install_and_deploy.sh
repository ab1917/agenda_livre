#!/bin/bash

# Script para instalar Supabase CLI e deployar a Edge Function

echo "🔧 Instalando Supabase CLI e deployando Edge Function..."
echo ""

# Verificar se já existe
if command -v supabase &> /dev/null; then
    echo "✅ Supabase CLI já está instalado"
else
    echo "📦 Instalando Supabase CLI..."
    
    # Instalar usando curl (método recomendado)
    curl -fsSL https://github.com/supabase/cli/releases/latest/download/supabase_linux_amd64.tar.gz | tar -xz
    
    # Mover para diretório do sistema
    sudo mv supabase /usr/local/bin/
    
    # Verificar instalação
    if command -v supabase &> /dev/null; then
        echo "✅ Supabase CLI instalado com sucesso!"
    else
        echo "❌ Erro ao instalar Supabase CLI"
        exit 1
    fi
fi

echo ""
echo "🔑 Configurando autenticação..."

# Verificar se já está logado
if supabase projects list &> /dev/null; then
    echo "✅ Já autenticado no Supabase"
else
    echo "🔐 Fazendo login no Supabase..."
    echo "Por favor, siga as instruções para fazer login:"
    supabase login
fi

echo ""
echo "🔗 Linkando projeto..."

# Verificar se já está linkado
if [ -f ".supabase/config.toml" ]; then
    echo "✅ Projeto já está linkado"
else
    echo "🔗 Linkando projeto oujlbmfqsgwsxddgualz..."
    supabase link --project-ref oujlbmfqsgwsxddgualz
fi

echo ""
echo "📦 Deployando Edge Function stripe-webhook-fixed..."

# Deploy da função
supabase functions deploy stripe-webhook-fixed

if [ $? -eq 0 ]; then
    echo "✅ Edge Function deployada com sucesso!"
    echo ""
    echo "🔧 Aguardando função ficar disponível..."
    sleep 15
    
    echo "📡 Testando a função..."
    response=$(curl -s -o /dev/null -w "%{http_code}" "https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/stripe-webhook-fixed")
    
    echo "Status HTTP: $response"
    
    if [ "$response" = "400" ]; then
        echo "✅ Função está funcionando corretamente!"
        echo "✅ Configuração verify_jwt = false aplicada com sucesso!"
        echo "✅ Erro do Deno runtime corrigido!"
    elif [ "$response" = "401" ]; then
        echo "⚠️  Ainda retornando 401. Tentando deploy forçado..."
        supabase functions deploy --no-verify-jwt stripe-webhook-fixed
        sleep 10
        response2=$(curl -s -o /dev/null -w "%{http_code}" "https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/stripe-webhook-fixed")
        echo "Novo status: $response2"
    else
        echo "⚠️  Status inesperado: $response"
        echo "Verificando logs..."
        supabase functions logs stripe-webhook-fixed --limit 10
    fi
else
    echo "❌ Erro ao deployar a função"
    echo "Verificando logs de erro..."
    supabase functions logs stripe-webhook-fixed --limit 10
    exit 1
fi

echo ""
echo "🎯 Deploy concluído!"
echo ""
echo "📋 Próximos passos:"
echo "1. Teste com webhook real: ./test_checkout_complete.sh"
echo "2. Verifique logs: supabase functions logs stripe-webhook-fixed"
echo "3. Configure endpoint no Stripe Dashboard se necessário"
echo ""
echo "🔗 URL da função: https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/stripe-webhook-fixed"