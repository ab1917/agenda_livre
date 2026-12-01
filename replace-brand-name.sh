#!/bin/bash

# Script para substituir "Agenda Livre" por "Você Agenda" em todos os arquivos

echo "🔄 Substituindo 'Agenda Livre' por 'Você Agenda'..."

# Substituir em arquivos TypeScript/React
find src -type f \( -name "*.tsx" -o -name "*.ts" -o -name "*.jsx" -o -name "*.js" \) -exec sed -i 's/Agenda Livre/Você Agenda/g' {} +

# Substituir em arquivos HTML
find public -type f -name "*.html" -exec sed -i 's/Agenda Livre/Você Agenda/g' {} +
find . -maxdepth 1 -type f -name "*.html" -exec sed -i 's/Agenda Livre/Você Agenda/g' {} +

# Substituir em arquivos de configuração
sed -i 's/Agenda Livre/Você Agenda/g' public/manifest.json 2>/dev/null || true

# Substituir referências a logo.svg por Logo_VoceAgenda.svg
find src -type f \( -name "*.tsx" -o -name "*.ts" -o -name "*.jsx" -o -name "*.js" \) -exec sed -i 's|/logo\.svg|/Logo_VoceAgenda.svg|g' {} +

# Substituir favicon
sed -i 's|/favicon\.svg|/Fivicon_VoceAgenda.svg|g' index.html

echo "✅ Substituições concluídas!"
echo ""
echo "📝 Arquivos modificados:"
git diff --name-only 2>/dev/null || echo "  (execute 'git status' para ver os arquivos modificados)"
