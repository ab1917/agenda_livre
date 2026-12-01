#!/bin/bash

# Script para configurar autenticação do Supabase CLI
echo "Configurando autenticação do Supabase CLI..."

# Carregar variáveis do .env
source .env

# Verificar se as variáveis necessárias estão definidas
if [ -z "$SUPABASE_PROJECT_ID" ]; then
    echo "❌ SUPABASE_PROJECT_ID não encontrado no .env"
    exit 1
fi

if [ -z "$SUPABASE_SERVICE_ROLE_KEY" ]; then
    echo "❌ SUPABASE_SERVICE_ROLE_KEY não encontrado no .env"
    exit 1
fi

echo "📋 Projeto ID: $SUPABASE_PROJECT_ID"
echo "🔑 Service Role Key encontrada"

# Configurar variáveis de ambiente para o Supabase CLI
export SUPABASE_ACCESS_TOKEN="$SUPABASE_SERVICE_ROLE_KEY"
export SUPABASE_DB_PASSWORD="Laranjeiras_777"

# Fazer login no Supabase CLI
echo "🔐 Fazendo login no Supabase CLI..."
./node_modules/supabase/bin/supabase auth login --token "$SUPABASE_SERVICE_ROLE_KEY"

if [ $? -eq 0 ]; then
    echo "✅ Login realizado com sucesso!"
else
    echo "❌ Erro no login. Tentando método alternativo..."
    
    # Método alternativo: definir token como variável de ambiente
    echo "🔄 Configurando token como variável de ambiente..."
    export SUPABASE_ACCESS_TOKEN="$SUPABASE_SERVICE_ROLE_KEY"
    
    echo "✅ Token configurado como variável de ambiente"
fi

# Verificar status da autenticação
echo "🔍 Verificando status da autenticação..."
./node_modules/supabase/bin/supabase projects list

if [ $? -eq 0 ]; then
    echo "✅ Autenticação funcionando corretamente!"
    echo "🚀 Agora você pode executar o deploy das Edge Functions"
else
    echo "❌ Ainda há problemas de autenticação"
    echo "💡 Soluções alternativas:"
    echo "   1. Acesse: https://supabase.com/dashboard/account/tokens"
    echo "   2. Gere um novo token de acesso"
    echo "   3. Execute: export SUPABASE_ACCESS_TOKEN='seu-novo-token'"
    echo "   4. Ou faça o deploy manual pelo dashboard do Supabase"
fi

echo "📝 Para usar o token em comandos futuros:"
echo "   export SUPABASE_ACCESS_TOKEN='$SUPABASE_SERVICE_ROLE_KEY'"
echo "   ./deploy_edge_functions.sh"