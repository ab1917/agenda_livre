#!/bin/bash

echo "🚀 Iniciando servidor de desenvolvimento..."

# Matar processos existentes na porta 5173
echo "🔄 Verificando processos na porta 5173..."
lsof -ti:5173 | xargs kill -9 2>/dev/null || echo "Nenhum processo encontrado na porta 5173"

# Limpar cache do npm
echo "🧹 Limpando cache..."
npm cache clean --force 2>/dev/null || true

# Iniciar servidor
echo "🎯 Iniciando Vite..."
npm run dev &

# Aguardar alguns segundos
sleep 5

# Verificar se o servidor está rodando
echo "🔍 Verificando se o servidor está ativo..."
if curl -s http://localhost:5173 > /dev/null; then
    echo "✅ Servidor rodando em http://localhost:5173"
    echo ""
    echo "📋 INSTRUÇÕES:"
    echo "1. Acesse: http://localhost:5173"
    echo "2. Faça login com suas credenciais"
    echo "3. Navegue até o dashboard"
    echo "4. Abra o console do navegador (F12)"
    echo "5. Verifique se não há erros 404 ou de get_user_plan_limits"
    echo ""
    echo "🎉 TESTE MANUAL PRONTO!"
else
    echo "❌ Servidor não está respondendo"
    echo "Tentando novamente..."
fi

# Manter o script rodando
wait