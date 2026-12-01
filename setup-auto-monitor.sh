#!/bin/bash

# Script de Instalação do Monitor Automático WhatsApp
# Evolution API <-> Supabase Sync Monitor

set -e

echo "🚀 === INSTALAÇÃO DO MONITOR AUTOMÁTICO ==="
echo "📅 $(date)"
echo ""

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Função para log colorido
log_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

log_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

log_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

log_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Verificar se está rodando como root
if [[ $EUID -eq 0 ]]; then
   log_error "Este script não deve ser executado como root"
   log_info "Execute como usuário normal: ./setup-auto-monitor.sh"
   exit 1
fi

# Diretório do projeto
PROJECT_DIR="/www/wwwroot/agenda_livre"
SERVICE_NAME="whatsapp-monitor"
SERVICE_FILE="${PROJECT_DIR}/${SERVICE_NAME}.service"
SYSTEM_SERVICE_FILE="/etc/systemd/system/${SERVICE_NAME}.service"

log_info "Diretório do projeto: $PROJECT_DIR"
log_info "Arquivo de serviço: $SERVICE_FILE"

# Verificar se estamos no diretório correto
if [ ! -f "$PROJECT_DIR/auto-sync-monitor.cjs" ]; then
    log_error "Arquivo auto-sync-monitor.cjs não encontrado em $PROJECT_DIR"
    exit 1
fi

# Verificar se o arquivo .env existe
if [ ! -f "$PROJECT_DIR/.env" ]; then
    log_error "Arquivo .env não encontrado em $PROJECT_DIR"
    log_info "Certifique-se de que o arquivo .env existe com SUPABASE_SERVICE_ROLE_KEY"
    exit 1
fi

# Verificar se SUPABASE_SERVICE_ROLE_KEY está no .env
if ! grep -q "SUPABASE_SERVICE_ROLE_KEY" "$PROJECT_DIR/.env"; then
    log_error "SUPABASE_SERVICE_ROLE_KEY não encontrada no arquivo .env"
    log_info "Adicione a linha: SUPABASE_SERVICE_ROLE_KEY=sua_service_key"
    exit 1
fi

log_success "Verificações iniciais concluídas"

# Tornar o script executável
log_info "Tornando auto-sync-monitor.cjs executável..."
chmod +x "$PROJECT_DIR/auto-sync-monitor.cjs"
log_success "Permissões configuradas"

# Testar execução única
log_info "Testando execução do monitor..."
cd "$PROJECT_DIR"
if node auto-sync-monitor.cjs --once; then
    log_success "Teste de execução bem-sucedido"
else
    log_error "Falha no teste de execução"
    log_info "Verifique os logs acima para identificar o problema"
    exit 1
fi

# Verificar se Node.js está instalado
if ! command -v node &> /dev/null; then
    log_error "Node.js não está instalado"
    log_info "Instale Node.js: curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash - && sudo apt-get install -y nodejs"
    exit 1
fi

NODE_VERSION=$(node --version)
log_success "Node.js encontrado: $NODE_VERSION"

# Verificar se systemd está disponível
if ! command -v systemctl &> /dev/null; then
    log_error "systemd não está disponível neste sistema"
    log_info "Execute manualmente: node auto-sync-monitor.cjs"
    exit 1
fi

log_success "systemd encontrado"

# Instalar o serviço systemd
log_info "Instalando serviço systemd..."

# Verificar se o arquivo de serviço existe
if [ ! -f "$SERVICE_FILE" ]; then
    log_error "Arquivo de serviço não encontrado: $SERVICE_FILE"
    exit 1
fi

# Copiar arquivo de serviço (precisa de sudo)
log_info "Copiando arquivo de serviço para /etc/systemd/system/..."
if sudo cp "$SERVICE_FILE" "$SYSTEM_SERVICE_FILE"; then
    log_success "Arquivo de serviço copiado"
else
    log_error "Falha ao copiar arquivo de serviço"
    exit 1
fi

# Recarregar systemd
log_info "Recarregando systemd..."
if sudo systemctl daemon-reload; then
    log_success "systemd recarregado"
else
    log_error "Falha ao recarregar systemd"
    exit 1
fi

# Habilitar o serviço
log_info "Habilitando serviço para iniciar automaticamente..."
if sudo systemctl enable "$SERVICE_NAME"; then
    log_success "Serviço habilitado"
else
    log_error "Falha ao habilitar serviço"
    exit 1
fi

# Iniciar o serviço
log_info "Iniciando serviço..."
if sudo systemctl start "$SERVICE_NAME"; then
    log_success "Serviço iniciado"
else
    log_error "Falha ao iniciar serviço"
    log_info "Verifique os logs: sudo journalctl -u $SERVICE_NAME -f"
    exit 1
fi

# Aguardar um pouco e verificar status
sleep 3

log_info "Verificando status do serviço..."
if sudo systemctl is-active --quiet "$SERVICE_NAME"; then
    log_success "Serviço está ativo e funcionando"
else
    log_error "Serviço não está ativo"
    log_info "Status: $(sudo systemctl is-active $SERVICE_NAME)"
    log_info "Verifique os logs: sudo journalctl -u $SERVICE_NAME -f"
    exit 1
fi

# Mostrar status detalhado
echo ""
log_info "Status detalhado do serviço:"
sudo systemctl status "$SERVICE_NAME" --no-pager -l

echo ""
log_success "=== INSTALAÇÃO CONCLUÍDA COM SUCESSO ==="
echo ""
log_info "📋 COMANDOS ÚTEIS:"
echo ""
echo "  # Ver logs em tempo real:"
echo "  sudo journalctl -u $SERVICE_NAME -f"
echo ""
echo "  # Parar o serviço:"
echo "  sudo systemctl stop $SERVICE_NAME"
echo ""
echo "  # Iniciar o serviço:"
echo "  sudo systemctl start $SERVICE_NAME"
echo ""
echo "  # Reiniciar o serviço:"
echo "  sudo systemctl restart $SERVICE_NAME"
echo ""
echo "  # Ver status:"
echo "  sudo systemctl status $SERVICE_NAME"
echo ""
echo "  # Desabilitar inicialização automática:"
echo "  sudo systemctl disable $SERVICE_NAME"
echo ""
echo "  # Executar manualmente (para testes):"
echo "  cd $PROJECT_DIR && node auto-sync-monitor.cjs --once"
echo ""
log_info "📊 MONITORAMENTO:"
echo "  - Verificação: a cada 5 minutos"
echo "  - Sincronização forçada: a cada 1 hora"
echo "  - Reinicialização automática em caso de falha"
echo "  - Logs disponíveis via journalctl"
echo ""
log_success "🎉 O monitor automático está agora funcionando em segundo plano!"
log_info "A sincronização entre Evolution API e Supabase será mantida automaticamente."
echo ""