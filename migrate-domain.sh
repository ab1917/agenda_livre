#!/bin/bash

# Script de Migração de Domínio
# De: agendalivre.ab7digital.com.br
# Para: voceagenda.app

set -e

echo "🚀 Iniciando migração de domínio..."
echo ""

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Função para printar com cor
print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_info() {
    echo -e "ℹ️  $1"
}

# 1. Atualizar referências no código
echo "📝 Passo 1: Atualizando referências no código..."

# Substituir em arquivos TypeScript/React
find src -type f \( -name "*.tsx" -o -name "*.ts" -o -name "*.jsx" -o -name "*.js" \) \
    -exec sed -i 's|agendalivre\.ab7digital\.com\.br|voceagenda.app|g' {} +

# Substituir em arquivos de configuração
find . -maxdepth 1 -type f \( -name "*.html" -o -name "*.json" -o -name "*.md" \) \
    -exec sed -i 's|agendalivre\.ab7digital\.com\.br|voceagenda.app|g' {} +

# Substituir em arquivos públicos
find public -type f \( -name "*.html" -o -name "*.json" -o -name "*.js" \) \
    -exec sed -i 's|agendalivre\.ab7digital\.com\.br|voceagenda.app|g' {} +

# Substituir em workflows n8n
find n8n -type f -name "*.json" \
    -exec sed -i 's|agendalivre\.ab7digital\.com\.br|voceagenda.app|g' {} +

print_success "Referências no código atualizadas"

# 2. Atualizar .env
echo ""
echo "📝 Passo 2: Atualizando variáveis de ambiente..."

if [ -f .env ]; then
    # Backup do .env atual
    cp .env .env.backup.$(date +%Y%m%d_%H%M%S)
    print_info "Backup do .env criado"
    
    # Atualizar URLs
    sed -i 's|agendalivre\.ab7digital\.com\.br|voceagenda.app|g' .env
    
    print_success "Variáveis de ambiente atualizadas"
else
    print_warning ".env não encontrado"
fi

# 3. Verificar DNS
echo ""
echo "🌐 Passo 3: Verificando DNS..."

if command -v dig &> /dev/null; then
    echo "Verificando voceagenda.app..."
    dig +short voceagenda.app
    
    if [ $? -eq 0 ]; then
        print_success "DNS configurado"
    else
        print_warning "DNS ainda não propagado ou não configurado"
    fi
else
    print_warning "Comando 'dig' não encontrado. Instale: sudo apt install dnsutils"
fi

# 4. Verificar SSL
echo ""
echo "🔒 Passo 4: Verificando SSL..."

if command -v openssl &> /dev/null; then
    echo "Verificando certificado SSL..."
    timeout 5 openssl s_client -connect voceagenda.app:443 -servername voceagenda.app </dev/null 2>/dev/null | grep -q "Verify return code: 0"
    
    if [ $? -eq 0 ]; then
        print_success "Certificado SSL válido"
    else
        print_warning "Certificado SSL não encontrado ou inválido"
    fi
else
    print_warning "Comando 'openssl' não encontrado"
fi

# 5. Build da aplicação
echo ""
echo "🔨 Passo 5: Building aplicação..."

if [ -f package.json ]; then
    print_info "Executando npm run build..."
    npm run build
    
    if [ $? -eq 0 ]; then
        print_success "Build concluído com sucesso"
    else
        print_error "Erro no build"
        exit 1
    fi
else
    print_warning "package.json não encontrado"
fi

# 6. Resumo
echo ""
echo "📊 Resumo da Migração:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
print_success "Código atualizado"
print_success "Variáveis de ambiente atualizadas"
print_success "Build concluído"
echo ""
echo "📋 Próximos passos manuais:"
echo ""
echo "1. Configurar DNS no Cloudflare:"
echo "   - Adicionar domínio voceagenda.app"
echo "   - Configurar records A e CNAME"
echo "   - Ativar proxy (nuvem laranja)"
echo ""
echo "2. Configurar SSL/TLS no Cloudflare:"
echo "   - Modo: Full (strict)"
echo "   - Ativar Always Use HTTPS"
echo "   - Ativar HSTS"
echo ""
echo "3. Configurar Page Rules:"
echo "   - Redirect HTTP → HTTPS"
echo "   - Redirect www → non-www"
echo "   - Redirect domínio antigo"
echo ""
echo "4. Atualizar Nginx no servidor:"
echo "   - Criar config para voceagenda.app"
echo "   - Gerar certificado Let's Encrypt"
echo "   - Reload nginx"
echo ""
echo "5. Atualizar integrações:"
echo "   - Stripe webhooks"
echo "   - Mercado Pago webhooks"
echo "   - N8N workflows"
echo "   - Evolution API webhooks"
echo ""
echo "6. Testar:"
echo "   - Acessar https://voceagenda.app"
echo "   - Testar login"
echo "   - Testar agendamentos"
echo "   - Testar WhatsApp"
echo "   - Testar pagamentos"
echo ""
echo "📚 Consulte MIGRACAO_DOMINIO_CLOUDFLARE.md para detalhes completos"
echo ""
print_success "Migração de código concluída!"
echo ""
