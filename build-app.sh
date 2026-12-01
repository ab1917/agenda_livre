#!/bin/bash

# Navegar para o diretório do projeto
cd /www/wwwroot/agenda_livre

# Limpar a pasta dist antes do build
rm -rf dist

# Fazer o build da aplicação
npm run build

# Verificar se o build foi bem-sucedido
if [ $? -eq 0 ]; then
  echo "Build concluído com sucesso!"
  
  # Garantir permissões corretas para os arquivos
  chmod -R 755 dist
else
  echo "Erro durante o build da aplicação!"
  exit 1
fi