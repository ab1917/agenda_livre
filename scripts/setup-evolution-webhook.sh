#!/bin/bash

# Script para configurar o webhook da Evolution API para o n8n
# Este script configura o webhook para enviar eventos de conexão do WhatsApp para o n8n

# Configurações
EVOLUTION_API_URL="https://evo.ab7digital.com.br"
N8N_WEBHOOK_URL="https://n8n.ab7digital.com.br/webhook/evolution-api/connection-status"
INSTANCE_NAME="agenda_livre"

# Verificar se a variável de ambiente EVOLUTION_API_KEY está definida
if [ -z "$EVOLUTION_API_KEY" ]; then
  echo "Erro: A variável de ambiente EVOLUTION_API_KEY não está definida."
  echo "Por favor, defina a variável de ambiente com sua chave API da Evolution API:"
  echo "export EVOLUTION_API_KEY=sua_chave_api"
  exit 1
fi

echo "Configurando webhook da Evolution API para o n8n..."

# Configurar o webhook para enviar eventos para o n8n
curl -X POST \
  "${EVOLUTION_API_URL}/webhook/set" \
  -H "Content-Type: application/json" \
  -H "apikey: ${EVOLUTION_API_KEY}" \
  -d "{
    \"instanceName\": \"${INSTANCE_NAME}\",
    \"url\": \"${N8N_WEBHOOK_URL}\",
    \"events\": [\"qr\", \"connection.update\", \"connection.open\"]
  }"

# Verificar o resultado
if [ $? -eq 0 ]; then
  echo "Webhook configurado com sucesso!"
  echo "Eventos de conexão do WhatsApp serão enviados para: ${N8N_WEBHOOK_URL}"
else
  echo "Erro ao configurar o webhook. Verifique as configurações e tente novamente."
fi

echo ""
echo "Para verificar o status atual da configuração do webhook, execute:"
echo "curl -X GET \"${EVOLUTION_API_URL}/webhook/find/${INSTANCE_NAME}\" -H \"apikey: \${EVOLUTION_API_KEY}\""
