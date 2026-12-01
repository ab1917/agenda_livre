#!/bin/bash

# Deploy Edge Functions to Supabase with proper authentication
echo "🚀 Deploying Edge Functions..."

# Carregar variáveis do .env
if [ -f .env ]; then
    source .env
    echo "✅ Variáveis do .env carregadas"
else
    echo "❌ Arquivo .env não encontrado"
    exit 1
fi

# Verificar se as variáveis necessárias estão definidas
if [ -z "$SUPABASE_PROJECT_ID" ]; then
    echo "❌ SUPABASE_PROJECT_ID não encontrado no .env"
    exit 1
fi

if [ -z "$SUPABASE_SERVICE_ROLE_KEY" ]; then
    echo "❌ SUPABASE_SERVICE_ROLE_KEY não encontrado no .env"
    exit 1
fi

# Verificar se o token de acesso pessoal está configurado
echo "🔐 Verificando autenticação..."

if [ -z "$SUPABASE_ACCESS_TOKEN" ]; then
    echo "❌ SUPABASE_ACCESS_TOKEN não encontrado!"
    echo "📋 Para resolver este problema:"
    echo "   1. Acesse: https://supabase.com/dashboard/account/tokens"
    echo "   2. Clique em 'Generate new token'"
    echo "   3. Nomeie: 'CLI Deploy Token'"
    echo "   4. Copie o token gerado (formato: sbp_...)"
    echo "   5. Execute: export SUPABASE_ACCESS_TOKEN=\"sbp_seu_token_aqui\""
    echo "   6. Execute novamente: ./deploy_edge_functions.sh"
    echo ""
    echo "💡 Alternativamente, você pode fazer o deploy manual pelo dashboard:"
    echo "   https://supabase.com/dashboard/project/$SUPABASE_PROJECT_ID/functions"
    exit 1
fi

PROJECT_REF="$SUPABASE_PROJECT_ID"

echo "📋 Projeto ID: $PROJECT_REF"
echo "🔑 Token de acesso configurado"

# Função para fazer deploy de uma Edge Function
deploy_function() {
    local function_name=$1
    echo "📦 Deploying $function_name function..."
    
    # Verificar se a pasta da função existe
    if [ ! -d "supabase/functions/$function_name" ]; then
        echo "⚠️  Pasta supabase/functions/$function_name não encontrada, pulando..."
        return 0
    fi
    
    ./node_modules/supabase/bin/supabase functions deploy $function_name --project-ref $PROJECT_REF
    
    if [ $? -eq 0 ]; then
        echo "✅ $function_name deployed successfully"
    else
        echo "❌ Failed to deploy $function_name"
        return 1
    fi
}

# Deploy das funções
deploy_function "stripe-webhook"
deploy_function "stripe-webhook-fixed"
deploy_function "mercadopago-webhook"
deploy_function "create-checkout-session"
deploy_function "cancel-subscription"
deploy_function "resume-subscription"

# Configurar secrets/variáveis de ambiente
echo "🔧 Setting environment variables..."

# Função para definir secret
set_secret() {
    local key=$1
    local value=$2
    echo "🔑 Setting $key..."
    
    ./node_modules/supabase/bin/supabase secrets set $key="$value" --project-ref $PROJECT_REF
    
    if [ $? -eq 0 ]; then
        echo "✅ $key set successfully"
    else
        echo "❌ Failed to set $key"
    fi
}

# Definir secrets do Stripe
if [ ! -z "$STRIPE_SECRET_KEY" ]; then
    set_secret "STRIPE_SECRET_KEY" "$STRIPE_SECRET_KEY"
fi

if [ ! -z "$STRIPE_WEBHOOK_SECRET" ]; then
    set_secret "STRIPE_WEBHOOK_SECRET" "$STRIPE_WEBHOOK_SECRET"
fi

if [ ! -z "$VITE_APP_URL" ]; then
    set_secret "APP_URL" "$VITE_APP_URL"
fi

echo "🎉 Edge Functions deployment completed!"
echo ""
echo "📋 Próximos passos:"
echo "   1. ✅ Execute o SQL no Supabase: EXECUTE_THIS_SQL_IN_SUPABASE.sql"
echo "   2. ✅ Teste o webhook com eventos reais do Stripe"
echo "   3. ✅ Monitore os logs no dashboard do Supabase"
echo ""
echo "🔗 Dashboard: https://supabase.com/dashboard/project/$PROJECT_REF"