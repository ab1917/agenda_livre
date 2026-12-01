#!/bin/bash

# Script para executar teste completo do sistema de bloqueio por atraso
# Autor: Sistema AgendaLivre
# Data: $(date)

echo "🚀 Iniciando Teste Completo do Sistema de Bloqueio por Atraso"
echo "=============================================================="

# Verificar se o Node.js está instalado
if ! command -v node &> /dev/null; then
    echo "❌ Node.js não encontrado. Por favor, instale o Node.js primeiro."
    exit 1
fi

# Verificar se o arquivo .env existe
if [ ! -f .env ]; then
    echo "❌ Arquivo .env não encontrado. Por favor, configure as variáveis de ambiente."
    exit 1
fi

# Verificar variáveis de ambiente necessárias
echo "🔍 Verificando variáveis de ambiente..."

if [ -z "$VITE_SUPABASE_URL" ]; then
    echo "❌ VITE_SUPABASE_URL não configurada"
    exit 1
fi

if [ -z "$SUPABASE_SERVICE_ROLE_KEY" ]; then
    echo "❌ SUPABASE_SERVICE_ROLE_KEY não configurada"
    exit 1
fi

echo "✅ Variáveis de ambiente OK"

# Instalar dependências se necessário
if [ ! -d "node_modules" ]; then
    echo "📦 Instalando dependências..."
    npm install
fi

# Executar teste do sistema
echo "🧪 Executando teste do sistema de bloqueio..."
node test_payment_overdue_system.cjs

# Verificar se o teste foi bem-sucedido
if [ $? -eq 0 ]; then
    echo ""
    echo "✅ TESTE CONCLUÍDO COM SUCESSO!"
    echo ""
    echo "📋 Próximos Passos:"
    echo "1. Executar as tabelas de notificação: CREATE_PAYMENT_NOTIFICATION_TABLES.sql"
    echo "2. Configurar Edge Function: supabase/functions/send-payment-notification/"
    echo "3. Configurar variáveis de ambiente para email/SMS:"
    echo "   - RESEND_API_KEY (para emails)"
    echo "   - TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER (para SMS)"
    echo "4. Testar notificações em ambiente de desenvolvimento"
    echo "5. Monitorar logs de notificação na produção"
    echo ""
    echo "🎉 Sistema de Bloqueio por Atraso está pronto para produção!"
else
    echo ""
    echo "❌ TESTE FALHOU!"
    echo "Por favor, verifique os logs acima e corrija os problemas encontrados."
    exit 1
fi