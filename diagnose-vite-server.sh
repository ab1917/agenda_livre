#!/bin/bash

echo "Diagnóstico do servidor Vite"
echo "==========================="

# Verificar se o processo Vite está em execução
echo "Verificando processo Vite..."
if pgrep -f "node.*vite" > /dev/null; then
  echo "✅ Servidor Vite está em execução"
  ps aux | grep "node.*vite" | grep -v grep
else
  echo "❌ Servidor Vite NÃO está em execução"
fi

# Verificar se a porta 4003 está em uso
echo -e "\nVerificando porta 4003..."
if netstat -tuln | grep ":4003" > /dev/null; then
  echo "✅ Porta 4003 está em uso"
  netstat -tuln | grep ":4003"
else
  echo "❌ Porta 4003 NÃO está em uso"
fi

# Verificar se a pasta dist existe
echo -e "\nVerificando pasta dist..."
if [ -d "/www/wwwroot/agenda_livre/dist" ]; then
  echo "✅ Pasta dist existe"
  ls -la /www/wwwroot/agenda_livre/dist | head -n 10
  echo "..."
else
  echo "❌ Pasta dist NÃO existe"
fi

# Verificar configuração do Nginx
echo -e "\nVerificando configuração do Nginx..."
sudo nginx -t

# Testar conexão com o servidor Vite
echo -e "\nTestando conexão com o servidor Vite..."
curl -I http://localhost:4003 2>/dev/null || echo "❌ Não foi possível conectar ao servidor Vite"

echo -e "\nDiagnóstico concluído!"