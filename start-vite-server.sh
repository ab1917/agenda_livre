#!/bin/bash

# Matar qualquer processo Vite existente
pkill -f "node.*vite" || true

# Navegar para o diretório do projeto
cd /www/wwwroot/agenda_livre

# Verificar se a pasta dist existe
if [ ! -d "dist" ]; then
  echo "Pasta dist não encontrada. Executando build..."
  npm run build
  
  if [ $? -ne 0 ]; then
    echo "Erro durante o build da aplicação!"
    exit 1
  fi
fi

# Iniciar o servidor Vite em modo de preview na porta 4003
# Adicionando configuração para garantir MIME types corretos
VITE_FORCE_SERVE_WITH_CORRECT_MIME_TYPES=true NODE_ENV=production npm run preview -- --port 4003 --host --strictPort &

# Salvar o PID do processo para referência futura
echo $! > .vite-server.pid

echo "Servidor Vite iniciado em modo de preview na porta 4003"
echo "Para parar o servidor: kill \$(cat .vite-server.pid)"