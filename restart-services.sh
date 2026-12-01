#!/bin/bash

echo "Reiniciando serviços para aplicar as alterações..."

# Parar o servidor Vite existente
pkill -f "node.*vite" || true

# Recarregar configuração do Nginx
echo "Recarregando configuração do Nginx..."
sudo nginx -t && sudo systemctl reload nginx

# Executar o build da aplicação
echo "Executando build da aplicação..."
bash build-app.sh

# Iniciar o servidor Vite
echo "Iniciando servidor Vite..."
bash start-vite-server.sh

echo "Serviços reiniciados com sucesso!"
echo "Acesse a aplicação em: https://agendalivre.ab7digital.com.br"