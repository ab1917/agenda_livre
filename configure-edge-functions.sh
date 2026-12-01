#!/bin/bash

# Script completo para configurar todas as Edge Functions do Agenda Livre
echo "🚀 Configurando Edge Functions do Agenda Livre..."
echo ""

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

PROJECT_REF="$SUPABASE_PROJECT_ID"
SUPABASE_CMD="./node_modules/.bin/supabase"

echo "📋 Projeto ID: $PROJECT_REF"
echo "🔧 Usando Supabase CLI local"

# Verificar autenticação
echo "🔐 Verificando autenticação..."
if ! $SUPABASE_CMD projects list &> /dev/null; then
    echo "🔑 Fazendo login no Supabase..."
    $SUPABASE_CMD login
fi

# Linkar projeto
echo "🔗 Linkando projeto..."
if [ ! -f ".supabase/config.toml" ]; then
    $SUPABASE_CMD link --project-ref $PROJECT_REF
else
    echo "✅ Projeto já linkado"
fi

# Função para fazer deploy de uma Edge Function
deploy_function() {
    local function_name=$1
    local description=$2
    echo ""
    echo "📦 Deployando $function_name ($description)..."
    
    # Verificar se a pasta da função existe
    if [ ! -d "supabase/functions/$function_name" ]; then
        echo "⚠️  Pasta supabase/functions/$function_name não encontrada, pulando..."
        return 0
    fi
    
    $SUPABASE_CMD functions deploy $function_name --project-ref $PROJECT_REF
    
    if [ $? -eq 0 ]; then
        echo "✅ $function_name deployado com sucesso"
        echo "🔗 URL: https://$PROJECT_REF.supabase.co/functions/v1/$function_name"
    else
        echo "❌ Falha ao deployar $function_name"
        return 1
    fi
}

# Deploy das Edge Functions por categoria
echo ""
echo "🎯 === WEBHOOKS DE PAGAMENTO ==="
deploy_function "stripe-webhook" "Webhook do Stripe"
deploy_function "stripe-webhook-fixed" "Webhook do Stripe (versão corrigida)"
deploy_function "mercadopago-webhook" "Webhook do Mercado Pago"
deploy_function "pagbank-webhook" "Webhook do PagBank"
deploy_function "pagseguro-webhook" "Webhook do PagSeguro"
deploy_function "payment-webhook" "Webhook unificado de pagamentos"

echo ""
echo "💳 === PROCESSAMENTO DE PAGAMENTOS ==="
deploy_function "stripe-payment" "Processamento de pagamentos Stripe"
deploy_function "mercadopago-payment" "Processamento de pagamentos Mercado Pago"
deploy_function "pagseguro-payment" "Processamento de pagamentos PagSeguro"
deploy_function "payments-create-link" "Criação de links de pagamento"
deploy_function "payments-process" "Processamento geral de pagamentos"
deploy_function "payments-get-settings" "Obtenção de configurações de pagamento"

echo ""
echo "📊 === MONITORAMENTO E SINCRONIZAÇÃO ==="
deploy_function "payment-monitor" "Monitor de pagamentos"
deploy_function "sync-payment-status" "Sincronização de status de pagamentos"

echo ""
echo "📱 === WHATSAPP ==="
deploy_function "send-whatsapp" "Envio de mensagens WhatsApp"
deploy_function "whatsapp-management" "Gerenciamento do WhatsApp"

# Configurar secrets/variáveis de ambiente
echo ""
echo "🔧 Configurando variáveis de ambiente..."

# Função para definir secret
set_secret() {
    local key=$1
    local value=$2
    
    if [ -z "$value" ]; then
        echo "⚠️  $key não definido no .env, pulando..."
        return 0
    fi
    
    echo "🔑 Configurando $key..."
    
    $SUPABASE_CMD secrets set $key="$value" --project-ref $PROJECT_REF
    
    if [ $? -eq 0 ]; then
        echo "✅ $key configurado com sucesso"
    else
        echo "❌ Falha ao configurar $key"
    fi
}

# Secrets do Stripe
echo "🟣 Configurando secrets do Stripe..."
set_secret "STRIPE_SECRET_KEY" "$STRIPE_SECRET_KEY"
set_secret "STRIPE_WEBHOOK_SECRET" "$STRIPE_WEBHOOK_SECRET"
set_secret "STRIPE_PUBLISHABLE_KEY" "$VITE_STRIPE_PUBLISHABLE_KEY"

# Secrets do Mercado Pago
echo "🟡 Configurando secrets do Mercado Pago..."
set_secret "MERCADOPAGO_ACCESS_TOKEN" "$MERCADOPAGO_ACCESS_TOKEN"
set_secret "MERCADOPAGO_WEBHOOK_SECRET" "$MERCADOPAGO_WEBHOOK_SECRET"

# Secrets do PagBank
echo "🟠 Configurando secrets do PagBank..."
set_secret "PAGBANK_TOKEN" "$PAGBANK_TOKEN"
set_secret "PAGBANK_WEBHOOK_SECRET" "$PAGBANK_WEBHOOK_SECRET"

# Secrets gerais
echo "🔧 Configurando secrets gerais..."
set_secret "APP_URL" "$VITE_APP_URL"
set_secret "SUPABASE_URL" "$VITE_SUPABASE_URL"
set_secret "SUPABASE_ANON_KEY" "$VITE_SUPABASE_ANON_KEY"
set_secret "SUPABASE_SERVICE_ROLE_KEY" "$SUPABASE_SERVICE_ROLE_KEY"

# Secrets do WhatsApp/Evolution API
echo "📱 Configurando secrets do WhatsApp..."
set_secret "EVOLUTION_API_URL" "$EVOLUTION_API_URL"
set_secret "EVOLUTION_API_KEY" "$EVOLUTION_API_KEY"
set_secret "WHATSAPP_INSTANCE_NAME" "$WHATSAPP_INSTANCE_NAME"

echo ""
echo "🎉 Configuração das Edge Functions concluída!"
echo ""
echo "📋 Próximos passos:"
echo "   1. ✅ Verificar se todas as funções estão ativas no dashboard"
echo "   2. ✅ Configurar webhooks nos provedores de pagamento:"
echo "      • Stripe: https://$PROJECT_REF.supabase.co/functions/v1/stripe-webhook-fixed"
echo "      • Mercado Pago: https://$PROJECT_REF.supabase.co/functions/v1/mercadopago-webhook"
echo "      • PagBank: https://$PROJECT_REF.supabase.co/functions/v1/pagbank-webhook"
echo "   3. ✅ Testar webhooks com eventos reais"
echo "   4. ✅ Monitorar logs no dashboard do Supabase"
echo ""
echo "🔗 Dashboard: https://supabase.com/dashboard/project/$PROJECT_REF/functions"
echo "📊 Logs: https://supabase.com/dashboard/project/$PROJECT_REF/logs/edge-functions"
echo ""
echo "💡 Para testar uma função específica:"
echo "   curl -X POST https://$PROJECT_REF.supabase.co/functions/v1/[nome-da-funcao]"