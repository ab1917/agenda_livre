#!/bin/bash

echo "🚀 Iniciando teste da implementação de lembretes..."
echo ""

# Verificar se o node_modules existe
if [ ! -d "node_modules" ]; then
    echo "📦 Instalando dependências..."
    npm install
fi

echo "🔧 Verificando estrutura do projeto..."

# Verificar arquivos essenciais
files=(
    "src/types/reminder.types.ts"
    "src/services/reminder/ReminderSettingsService.ts"
    "src/hooks/useReminderSettings.ts"
    "src/components/reminder/ReminderSettingsForm.tsx"
    "src/components/reminder/ReminderSettingsSummary.tsx"
    "src/pages/TestReminderSettings.tsx"
    "CREATE_REMINDER_TABLES.sql"
)

for file in "${files[@]}"; do
    if [ -f "$file" ]; then
        echo "✅ $file"
    else
        echo "❌ $file - FALTANDO!"
    fi
done

echo ""
echo "📋 Instruções para teste:"
echo "1. Execute o script SQL no Supabase:"
echo "   - Abra o Supabase Dashboard"
echo "   - Vá para SQL Editor"
echo "   - Cole o conteúdo de CREATE_REMINDER_TABLES.sql"
echo "   - Execute o script"
echo ""
echo "2. Inicie o servidor de desenvolvimento:"
echo "   npm run dev"
echo ""
echo "3. Acesse a página de teste:"
echo "   http://localhost:5173/test-reminder-settings"
echo ""
echo "4. Teste os seguintes cenários:"
echo "   - ID fictício: test-professional-123"
echo "   - Configure diferentes horários"
echo "   - Teste validação com dados inválidos"
echo "   - Verifique templates e variáveis"
echo ""
echo "🔍 Para debug:"
echo "   - Abra o console do navegador (F12)"
echo "   - Verifique logs de carregamento"
echo "   - Observe mensagens de erro/sucesso"
echo ""
echo "✨ A implementação está pronta para teste!"