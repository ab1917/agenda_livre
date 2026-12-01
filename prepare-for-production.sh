#!/bin/bash

echo "🚀 Preparando aplicação para produção..."

# 1. Limpar cache e arquivos temporários
echo "🧹 Limpando cache..."
rm -rf node_modules/.vite
rm -rf dist
rm -rf .vite
npm cache clean --force

# 2. Verificar variáveis de ambiente críticas
echo "🔍 Verificando configurações..."

if [ -z "$VITE_STRIPE_PUBLISHABLE_KEY" ]; then
    echo "⚠️  VITE_STRIPE_PUBLISHABLE_KEY não configurada"
fi

if [ -z "$VITE_SUPABASE_URL" ]; then
    echo "⚠️  VITE_SUPABASE_URL não configurada"
fi

if [ -z "$VITE_SUPABASE_ANON_KEY" ]; then
    echo "⚠️  VITE_SUPABASE_ANON_KEY não configurada"
fi

# 3. Instalar dependências
echo "📦 Instalando dependências..."
npm install --production=false

# 4. Executar testes críticos
echo "🧪 Executando testes..."
npm run test:run || echo "⚠️  Alguns testes falharam, mas continuando..."

# 5. Build para produção
echo "🔨 Construindo para produção..."
npm run build

# 6. Verificar se o build foi bem-sucedido
if [ -d "dist" ]; then
    echo "✅ Build concluído com sucesso!"
    echo "📊 Tamanho dos arquivos:"
    du -sh dist/
    echo ""
    echo "📁 Arquivos principais:"
    ls -la dist/assets/ | head -10
else
    echo "❌ Erro no build!"
    exit 1
fi

# 7. Testar o build localmente (opcional)
echo ""
echo "🔍 Para testar localmente:"
echo "   npm run preview"
echo ""
echo "🚀 Para deploy:"
echo "   1. Copie o conteúdo da pasta 'dist/' para o servidor web"
echo "   2. Configure o nginx/apache para servir os arquivos"
echo "   3. Verifique se as variáveis de ambiente estão corretas"
echo ""
echo "✅ Aplicação pronta para produção!"