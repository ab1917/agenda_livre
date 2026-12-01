#!/bin/bash

# Script de configuração dos workflows WhatsApp para n8n
# Este script configura os workflows de confirmação e lembrete no n8n

set -e

echo "🚀 Configurando workflows WhatsApp para Agenda Livre..."

# Verificar se as variáveis de ambiente estão configuradas
if [ -z "$N8N_URL" ]; then
    echo "❌ Variável N8N_URL não configurada"
    echo "   Configure com: export N8N_URL=https://n8n.ab7digital.com.br"
    exit 1
fi

if [ -z "$N8N_API_KEY" ]; then
    echo "❌ Variável N8N_API_KEY não configurada"
    echo "   Configure com: export N8N_API_KEY=sua-api-key"
    exit 1
fi

echo "✅ Variáveis de ambiente configuradas"
echo "   N8N_URL: $N8N_URL"

# Função para importar workflow
import_workflow() {
    local workflow_file=$1
    local workflow_name=$2
    
    echo "📥 Importando workflow: $workflow_name"
    
    if [ ! -f "$workflow_file" ]; then
        echo "❌ Arquivo não encontrado: $workflow_file"
        return 1
    fi
    
    # Importar workflow via API do n8n
    response=$(curl -s -X POST \
        "$N8N_URL/api/v1/workflows" \
        -H "X-N8N-API-KEY: $N8N_API_KEY" \
        -H "Content-Type: application/json" \
        -d @"$workflow_file")
    
    if echo "$response" | grep -q '"id"'; then
        workflow_id=$(echo "$response" | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
        echo "✅ Workflow importado com sucesso - ID: $workflow_id"
        
        # Ativar o workflow
        echo "🔄 Ativando workflow..."
        activate_response=$(curl -s -X POST \
            "$N8N_URL/api/v1/workflows/$workflow_id/activate" \
            -H "X-N8N-API-KEY: $N8N_API_KEY")
        
        if echo "$activate_response" | grep -q '"active":true'; then
            echo "✅ Workflow ativado com sucesso"
        else
            echo "⚠️  Workflow importado mas não foi possível ativar automaticamente"
        fi
    else
        echo "❌ Erro ao importar workflow:"
        echo "$response"
        return 1
    fi
}

# Verificar se o n8n está acessível
echo "🔍 Verificando conectividade com n8n..."
health_check=$(curl -s -o /dev/null -w "%{http_code}" "$N8N_URL/healthz" || echo "000")

if [ "$health_check" != "200" ]; then
    echo "❌ n8n não está acessível em $N8N_URL"
    echo "   Código de resposta: $health_check"
    exit 1
fi

echo "✅ n8n está acessível"

# Importar workflows
echo ""
echo "📦 Importando workflows..."

# Workflow de Confirmação
if import_workflow "whatsapp-confirmation-enhanced.json" "WhatsApp Confirmação - Agenda Livre"; then
    echo "✅ Workflow de confirmação configurado"
    echo "   Webhook URL: $N8N_URL/webhook/whatsapp/confirmation"
else
    echo "❌ Falha ao configurar workflow de confirmação"
fi

echo ""

# Workflow de Lembrete
if import_workflow "whatsapp-reminder-enhanced.json" "WhatsApp Lembrete - Agenda Livre"; then
    echo "✅ Workflow de lembrete configurado"
    echo "   Webhook URL: $N8N_URL/webhook/whatsapp/reminder"
else
    echo "❌ Falha ao configurar workflow de lembrete"
fi

echo ""
echo "📋 Configuração de Cron Job para Lembretes Automáticos"
echo "   Para ativar lembretes automáticos, configure o seguinte cron job:"
echo ""
echo "   # Executar a cada 30 minutos"
echo "   */30 * * * * /usr/bin/node $(pwd)/schedule-reminders-cron.js >> /var/log/whatsapp-reminders.log 2>&1"
echo ""
echo "   Para configurar:"
echo "   1. Execute: crontab -e"
echo "   2. Adicione a linha acima"
echo "   3. Salve e saia"
echo ""

echo "🔧 Configurações Necessárias no n8n:"
echo ""
echo "1. Credenciais do Supabase:"
echo "   - Nome: 'supabase-main'"
echo "   - URL: $VITE_SUPABASE_URL"
echo "   - Service Role Key: [Configurar no n8n]"
echo ""
echo "2. Autenticação do Webhook:"
echo "   - Nome: 'webhook-auth'"
echo "   - Header: 'Authorization'"
echo "   - Value: 'Bearer [seu-token]'"
echo ""

echo "📱 URLs dos Webhooks Configurados:"
echo "   Confirmação: $N8N_URL/webhook/whatsapp/confirmation"
echo "   Lembrete:    $N8N_URL/webhook/whatsapp/reminder"
echo ""

echo "🧪 Teste os Webhooks:"
echo ""
echo "# Teste de Confirmação"
echo "curl -X POST $N8N_URL/webhook/whatsapp/confirmation \\"
echo "  -H 'Content-Type: application/json' \\"
echo "  -H 'Authorization: Bearer seu-token' \\"
echo "  -d '{"
echo "    \"appointment_id\": \"test-123\","
echo "    \"number\": \"5511999999999\""
echo "  }'"
echo ""
echo "# Teste de Lembrete"
echo "curl -X POST $N8N_URL/webhook/whatsapp/reminder \\"
echo "  -H 'Content-Type: application/json' \\"
echo "  -H 'Authorization: Bearer seu-token' \\"
echo "  -d '{"
echo "    \"appointment_id\": \"test-123\""
echo "  }'"
echo ""

echo "✅ Configuração dos workflows WhatsApp concluída!"
echo ""
echo "📚 Próximos passos:"
echo "1. Configure as credenciais no n8n"
echo "2. Teste os webhooks"
echo "3. Configure o cron job para lembretes automáticos"
echo "4. Integre os webhooks no sistema React"
echo ""
echo "📖 Consulte a documentação em: workflows-documentation.md"