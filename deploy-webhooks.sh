#!/bin/bash

# Script para fazer deploy das Edge Functions de webhook
# Execute este script para deployar os webhooks do PagSeguro e Stripe

echo "🚀 Deployando Edge Functions de Webhook..."
echo ""

# Verificar se o Supabase CLI está disponível
if ! command -v supabase &> /dev/null; then
    echo "❌ Supabase CLI não encontrado. Tentando usar versão local..."
    
    # Verificar se existe uma versão local
    if [ -f "./node_modules/.bin/supabase" ]; then
        SUPABASE_CMD="./node_modules/.bin/supabase"
        echo "✅ Usando Supabase CLI local"
    else
        echo "❌ Supabase CLI não encontrado. Instalando..."
        npm install -g supabase
        SUPABASE_CMD="supabase"
    fi
else
    SUPABASE_CMD="supabase"
    echo "✅ Supabase CLI encontrado"
fi

echo ""
echo "📡 Fazendo login no Supabase..."
$SUPABASE_CMD login

echo ""
echo "🔗 Linkando projeto..."
$SUPABASE_CMD link --project-ref oujlbmfqsgwsxddgualz

echo ""
echo "📦 Deployando Edge Functions..."

# Deploy PagSeguro Webhook
echo "🟡 Deployando pagseguro-webhook..."
$SUPABASE_CMD functions deploy pagseguro-webhook
if [ $? -eq 0 ]; then
    echo "✅ pagseguro-webhook deployado com sucesso"
else
    echo "❌ Erro ao deployar pagseguro-webhook"
fi

echo ""

# Deploy Stripe Webhook
echo "🟣 Deployando stripe-webhook..."
$SUPABASE_CMD functions deploy stripe-webhook
if [ $? -eq 0 ]; then
    echo "✅ stripe-webhook deployado com sucesso"
else
    echo "❌ Erro ao deployar stripe-webhook"
fi

echo ""

# Deploy Mercado Pago Webhook (garantir que está atualizado)
echo "🟢 Deployando mercadopago-webhook..."
$SUPABASE_CMD functions deploy mercadopago-webhook
if [ $? -eq 0 ]; then
    echo "✅ mercadopago-webhook deployado com sucesso"
else
    echo "❌ Erro ao deployar mercadopago-webhook"
fi

echo ""
echo "🎉 Deploy das Edge Functions concluído!"
echo ""
echo "📋 URLs dos Webhooks:"
echo "   🟢 Mercado Pago: https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/mercadopago-webhook"
echo "   🟡 PagSeguro: https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/pagseguro-webhook"
echo "   🟣 Stripe: https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/stripe-webhook"
echo ""
echo "📝 Próximos passos:"
echo "   1. Configure os webhooks nos respectivos painéis dos provedores"
echo "   2. Execute o teste novamente: node test-payment-system.js"
echo "   3. Teste os pagamentos na aplicação"
echo ""
echo "🔗 Dashboard do Supabase: https://supabase.com/dashboard/project/oujlbmfqsgwsxddgualz/functions"