#!/bin/bash

# Script para executar migration da tabela appointment_status_history via psql
# Uso: bash execute-history-migration.sh

echo "🚀 Executando migration da tabela appointment_status_history..."
echo ""

# Connection string do Supabase
DB_URL="postgresql://postgres.dxurcwpunwrzispdckdh:NL76x1NmdfHMpRMT@aws-0-us-west-2.pooler.supabase.com:5432/postgres"

# Executar o SQL
psql "$DB_URL" -f CREATE_APPOINTMENT_STATUS_HISTORY_TABLE.sql

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Migration executada com sucesso!"
    echo ""
    echo "🔍 Verificando tabela criada..."
    echo ""
    
    # Verificar se a tabela foi criada
    psql "$DB_URL" -c "SELECT table_name FROM information_schema.tables WHERE table_name = 'appointment_status_history';"
    
    echo ""
    echo "📋 Estrutura da tabela:"
    echo ""
    psql "$DB_URL" -c "SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'appointment_status_history' ORDER BY ordinal_position;"
    
    echo ""
    echo "🎉 Migration concluída!"
else
    echo ""
    echo "❌ Erro ao executar migration"
    echo "   Por favor, execute manualmente no Supabase Dashboard"
    exit 1
fi
