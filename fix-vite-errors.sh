#!/bin/bash

echo "🔧 Corrigindo erros do Vite..."

# Parar processos do Vite
echo "⏹️ Parando processos do Vite..."
pkill -f "vite"
pkill -f "node.*vite"

# Limpar cache do Vite
echo "🧹 Limpando cache do Vite..."
rm -rf node_modules/.vite
rm -rf dist
rm -rf .vite

# Limpar cache do npm
echo "🧹 Limpando cache do npm..."
npm cache clean --force

# Reinstalar dependências críticas
echo "📦 Reinstalando dependências críticas..."
npm install --no-cache

# Verificar se há problemas de dependências
echo "🔍 Verificando dependências..."
npm audit fix --force

# Recompilar o projeto
echo "🔨 Recompilando projeto..."
npm run build:dev

echo "✅ Correções aplicadas! Reinicie o servidor com: npm run dev"