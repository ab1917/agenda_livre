#!/bin/bash

echo "🚀 Iniciando deploy..."

# Parar o PM2
echo "⏸️  Parando PM2..."
pm2 stop all

# Fazer o build
echo "🔨 Fazendo build da aplicação..."
npm run build

# Verificar se o build foi bem-sucedido
if [ $? -eq 0 ]; then
    echo "✅ Build concluído com sucesso!"
    
    # Reiniciar o PM2
    echo "🔄 Reiniciando PM2..."
    pm2 restart all
    
    # Mostrar status
    echo "📊 Status do PM2:"
    pm2 status
    
    echo "✅ Deploy concluído com sucesso!"
else
    echo "❌ Erro no build! Reiniciando PM2 com versão anterior..."
    pm2 restart all
    exit 1
fi
