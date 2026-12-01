#!/bin/bash

# Script para configurar monitoramento automático de assinaturas
# Este script configura cron jobs para verificar assinaturas e processar renovações

set -e

echo "🔧 Configurando monitoramento automático de assinaturas..."

# Verificar se o Supabase CLI está instalado
if ! command -v supabase &> /dev/null; then
    echo "❌ Supabase CLI não encontrado. Instale primeiro: npm install -g supabase"
    exit 1
fi

# Verificar se estamos no diretório correto
if [ ! -f "supabase/config.toml" ]; then
    echo "❌ Arquivo supabase/config.toml não encontrado. Execute este script na raiz do projeto."
    exit 1
fi

# Obter a URL do projeto Supabase
SUPABASE_URL=$(grep 'api_url' supabase/config.toml | cut -d'"' -f2)
if [ -z "$SUPABASE_URL" ]; then
    echo "❌ URL do Supabase não encontrada no config.toml"
    exit 1
fi

echo "📡 URL do Supabase: $SUPABASE_URL"

# Verificar se as variáveis de ambiente estão configuradas
if [ -z "$SUPABASE_SERVICE_ROLE_KEY" ]; then
    echo "⚠️  SUPABASE_SERVICE_ROLE_KEY não está configurada"
    echo "   Configure esta variável de ambiente antes de executar os cron jobs"
fi

# Criar diretório para logs se não existir
LOG_DIR="/var/log/agenda-livre"
sudo mkdir -p "$LOG_DIR"
sudo chown $(whoami):$(whoami) "$LOG_DIR"

echo "📁 Diretório de logs criado: $LOG_DIR"

# Criar script de monitoramento
MONITOR_SCRIPT="/usr/local/bin/agenda-livre-monitor.sh"
sudo tee "$MONITOR_SCRIPT" > /dev/null << EOF
#!/bin/bash

# Script de monitoramento de assinaturas
# Executado automaticamente via cron

set -e

# Configurações
SUPABASE_URL="$SUPABASE_URL"
LOG_FILE="$LOG_DIR/subscription-monitor.log"
ERROR_LOG="$LOG_DIR/subscription-monitor-error.log"

# Função para log com timestamp
log() {
    echo "[\$(date '+%Y-%m-%d %H:%M:%S')] \$1" >> "\$LOG_FILE"
}

error_log() {
    echo "[\$(date '+%Y-%m-%d %H:%M:%S')] ERROR: \$1" >> "\$ERROR_LOG"
    echo "[\$(date '+%Y-%m-%d %H:%M:%S')] ERROR: \$1" >> "\$LOG_FILE"
}

# Verificar se as variáveis de ambiente estão configuradas
if [ -z "\$SUPABASE_SERVICE_ROLE_KEY" ]; then
    error_log "SUPABASE_SERVICE_ROLE_KEY não está configurada"
    exit 1
fi

log "Iniciando monitoramento de assinaturas..."

# Função para fazer requisições para as Edge Functions
make_request() {
    local action="\$1"
    local url="\${SUPABASE_URL}/functions/v1/subscription-monitor?action=\${action}"
    
    log "Executando ação: \$action"
    
    response=\$(curl -s -w "\n%{http_code}" \\
        -H "Authorization: Bearer \$SUPABASE_SERVICE_ROLE_KEY" \\
        -H "Content-Type: application/json" \\
        "\$url" 2>>"\$ERROR_LOG")
    
    # Separar resposta e código HTTP
    http_code=\$(echo "\$response" | tail -n1)
    body=\$(echo "\$response" | head -n -1)
    
    if [ "\$http_code" -eq 200 ]; then
        log "Ação \$action executada com sucesso: \$body"
        return 0
    else
        error_log "Falha na ação \$action (HTTP \$http_code): \$body"
        return 1
    fi
}

# Executar verificações baseadas no argumento
case "\$1" in
    "check")
        log "=== Verificação de assinaturas ==="
        make_request "check"
        ;;
    "grace")
        log "=== Processamento de período de carência ==="
        make_request "grace"
        ;;
    "report")
        log "=== Geração de relatório ==="
        make_request "report"
        ;;
    "full")
        log "=== Monitoramento completo ==="
        make_request "check"
        sleep 5
        make_request "grace"
        sleep 5
        make_request "report"
        ;;
    *)
        error_log "Ação não reconhecida: \$1. Use: check, grace, report, ou full"
        exit 1
        ;;
esac

log "Monitoramento concluído."
EOF

# Tornar o script executável
sudo chmod +x "$MONITOR_SCRIPT"

echo "📜 Script de monitoramento criado: $MONITOR_SCRIPT"

# Criar entrada no crontab
CRONTAB_ENTRY="# Agenda Livre - Monitoramento de Assinaturas
# Verificar assinaturas a cada 6 horas
0 */6 * * * $MONITOR_SCRIPT check >> $LOG_DIR/cron.log 2>&1

# Processar período de carência diariamente às 9h
0 9 * * * $MONITOR_SCRIPT grace >> $LOG_DIR/cron.log 2>&1

# Gerar relatório semanal (domingo às 8h)
0 8 * * 0 $MONITOR_SCRIPT report >> $LOG_DIR/cron.log 2>&1

# Monitoramento completo diário às 2h
0 2 * * * $MONITOR_SCRIPT full >> $LOG_DIR/cron.log 2>&1"

echo "⏰ Configurando cron jobs..."

# Backup do crontab atual
crontab -l > /tmp/crontab_backup_$(date +%Y%m%d_%H%M%S) 2>/dev/null || true

# Remover entradas antigas do Agenda Livre se existirem
(crontab -l 2>/dev/null | grep -v "Agenda Livre" | grep -v "agenda-livre-monitor.sh" || true) | crontab -

# Adicionar novas entradas
(crontab -l 2>/dev/null; echo "$CRONTAB_ENTRY") | crontab -

echo "✅ Cron jobs configurados com sucesso!"

# Criar script de teste
TEST_SCRIPT="/usr/local/bin/agenda-livre-test-monitor.sh"
sudo tee "$TEST_SCRIPT" > /dev/null << EOF
#!/bin/bash

echo "🧪 Testando monitoramento de assinaturas..."

# Testar cada função
echo "📊 Testando verificação de assinaturas..."
$MONITOR_SCRIPT check

echo ""
echo "⏳ Testando processamento de período de carência..."
$MONITOR_SCRIPT grace

echo ""
echo "📈 Testando geração de relatório..."
$MONITOR_SCRIPT report

echo ""
echo "📋 Últimas 10 linhas do log:"
tail -n 10 "$LOG_DIR/subscription-monitor.log" 2>/dev/null || echo "Log ainda não criado"

echo ""
echo "✅ Teste concluído! Verifique os logs em $LOG_DIR"
EOF

sudo chmod +x "$TEST_SCRIPT"

echo "🧪 Script de teste criado: $TEST_SCRIPT"

# Criar script de status
STATUS_SCRIPT="/usr/local/bin/agenda-livre-monitor-status.sh"
sudo tee "$STATUS_SCRIPT" > /dev/null << EOF
#!/bin/bash

echo "📊 Status do Monitoramento de Assinaturas"
echo "========================================"
echo ""

echo "📅 Cron jobs configurados:"
crontab -l | grep -A 10 "Agenda Livre" || echo "Nenhum cron job encontrado"

echo ""
echo "📁 Arquivos de log:"
ls -la "$LOG_DIR/" 2>/dev/null || echo "Diretório de logs não encontrado"

echo ""
echo "📋 Últimas execuções (últimas 20 linhas):"
tail -n 20 "$LOG_DIR/subscription-monitor.log" 2>/dev/null || echo "Log principal não encontrado"

echo ""
echo "❌ Últimos erros (últimas 10 linhas):"
tail -n 10 "$LOG_DIR/subscription-monitor-error.log" 2>/dev/null || echo "Nenhum erro registrado"

echo ""
echo "🔧 Scripts disponíveis:"
echo "  - Monitoramento: $MONITOR_SCRIPT"
echo "  - Teste: $TEST_SCRIPT"
echo "  - Status: $STATUS_SCRIPT"
EOF

sudo chmod +x "$STATUS_SCRIPT"

echo "📊 Script de status criado: $STATUS_SCRIPT"

echo ""
echo "🎉 Configuração concluída com sucesso!"
echo ""
echo "📋 Resumo:"
echo "  ✅ Script de monitoramento: $MONITOR_SCRIPT"
echo "  ✅ Script de teste: $TEST_SCRIPT"
echo "  ✅ Script de status: $STATUS_SCRIPT"
echo "  ✅ Logs em: $LOG_DIR"
echo "  ✅ Cron jobs configurados"
echo ""
echo "🚀 Próximos passos:"
echo "  1. Configure a variável SUPABASE_SERVICE_ROLE_KEY no ambiente"
echo "  2. Execute o teste: sudo $TEST_SCRIPT"
echo "  3. Verifique o status: sudo $STATUS_SCRIPT"
echo "  4. Monitore os logs em $LOG_DIR"
echo ""
echo "⏰ Cronograma de execução:"
echo "  - Verificação de assinaturas: a cada 6 horas"
echo "  - Processamento de carência: diariamente às 9h"
echo "  - Relatório semanal: domingos às 8h"
echo "  - Monitoramento completo: diariamente às 2h"
echo ""
echo "📖 Para mais informações, consulte a documentação do projeto."