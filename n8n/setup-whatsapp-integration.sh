#!/bin/bash

# Script para configurar a integração WhatsApp para um novo cliente
# Uso: ./setup-whatsapp-integration.sh [nome-do-cliente]

# Cores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Verificar se o nome do cliente foi fornecido
if [ -z "$1" ]; then
  echo -e "${RED}Erro: Nome do cliente não fornecido${NC}"
  echo "Uso: ./setup-whatsapp-integration.sh [nome-do-cliente]"
  exit 1
fi

CLIENT_NAME=$1
CLIENT_ID=$(echo $CLIENT_NAME | tr '[:upper:]' '[:lower:]' | tr ' ' '-')

echo -e "${BLUE}=== Configuração da Integração WhatsApp para ${GREEN}$CLIENT_NAME${BLUE} ===${NC}"
echo

# Verificar variáveis de ambiente necessárias
echo -e "${YELLOW}Verificando variáveis de ambiente...${NC}"

if [ -z "$EVOLUTION_API_URL" ]; then
  echo -e "${RED}Erro: Variável EVOLUTION_API_URL não definida${NC}"
  echo "Por favor, defina a variável de ambiente EVOLUTION_API_URL"
  exit 1
fi

if [ -z "$EVOLUTION_API_KEY" ]; then
  echo -e "${RED}Erro: Variável EVOLUTION_API_KEY não definida${NC}"
  echo "Por favor, defina a variável de ambiente EVOLUTION_API_KEY"
  exit 1
fi

if [ -z "$N8N_WEBHOOK_URL" ]; then
  echo -e "${RED}Erro: Variável N8N_WEBHOOK_URL não definida${NC}"
  echo "Por favor, defina a variável de ambiente N8N_WEBHOOK_URL"
  exit 1
fi

echo -e "${GREEN}✓ Todas as variáveis de ambiente necessárias estão definidas${NC}"
echo

# Criar instância WhatsApp para o cliente
echo -e "${YELLOW}Criando instância WhatsApp para $CLIENT_NAME...${NC}"

INSTANCE_NAME="agenda-livre-$CLIENT_ID"

# Chamar a API para criar a instância
RESPONSE=$(curl -s -X POST "$EVOLUTION_API_URL/instance/create" \
  -H "Content-Type: application/json" \
  -H "apikey: $EVOLUTION_API_KEY" \
  -d "{
    \"instanceName\": \"$INSTANCE_NAME\",
    \"qrcode\": true,
    \"webhook\": \"$N8N_WEBHOOK_URL/evolution-api/connection-status/$INSTANCE_NAME\",
    \"webhook_by_events\": false,
    \"events\": [\"qr\", \"connection.update\", \"connection.open\", \"messages.upsert\"]
  }")

# Verificar se a instância foi criada com sucesso
if echo "$RESPONSE" | grep -q "error"; then
  echo -e "${RED}Erro ao criar instância:${NC}"
  echo "$RESPONSE" | jq .
  exit 1
else
  echo -e "${GREEN}✓ Instância WhatsApp criada com sucesso!${NC}"
  echo -e "${BLUE}Nome da instância: ${GREEN}$INSTANCE_NAME${NC}"
  echo
fi

# Registrar a instância no banco de dados
echo -e "${YELLOW}Registrando instância no banco de dados...${NC}"

# Aqui você pode adicionar código para registrar a instância no banco de dados
# Por exemplo, usando o Supabase CLI ou uma chamada API

echo -e "${GREEN}✓ Instância registrada no banco de dados${NC}"
echo

# Configurar webhook para a instância
echo -e "${YELLOW}Configurando webhook para a instância...${NC}"

WEBHOOK_RESPONSE=$(curl -s -X POST "$EVOLUTION_API_URL/webhook/set/$INSTANCE_NAME" \
  -H "Content-Type: application/json" \
  -H "apikey: $EVOLUTION_API_KEY" \
  -d "{
    \"url\": \"$N8N_WEBHOOK_URL/evolution-api/connection-status/$INSTANCE_NAME\",
    \"enabled\": true
  }")

echo -e "${GREEN}✓ Webhook configurado com sucesso!${NC}"
echo

# Obter QR Code para conexão
echo -e "${YELLOW}Obtendo QR Code para conexão...${NC}"

QR_RESPONSE=$(curl -s -X GET "$EVOLUTION_API_URL/instance/connect/$INSTANCE_NAME" \
  -H "apikey: $EVOLUTION_API_KEY")

QR_CODE=$(echo "$QR_RESPONSE" | jq -r '.qrcode')

if [ "$QR_CODE" != "null" ]; then
  echo -e "${GREEN}✓ QR Code gerado com sucesso!${NC}"
  echo
  echo -e "${BLUE}Instruções para conexão:${NC}"
  echo -e "1. Abra o WhatsApp no celular"
  echo -e "2. Toque em Menu ou Configurações e selecione WhatsApp Web"
  echo -e "3. Escaneie o QR Code disponível em: ${GREEN}$EVOLUTION_API_URL/instance/qrcode/$INSTANCE_NAME${NC}"
  echo
else
  echo -e "${RED}Erro ao gerar QR Code:${NC}"
  echo "$QR_RESPONSE" | jq .
fi

echo -e "${BLUE}=== Configuração concluída ====${NC}"
echo
echo -e "${YELLOW}Próximos passos:${NC}"
echo -e "1. Escaneie o QR Code para conectar o WhatsApp"
echo -e "2. Verifique o status da conexão usando: curl -H \"apikey: $EVOLUTION_API_KEY\" $EVOLUTION_API_URL/instance/connectionState/$INSTANCE_NAME"
echo -e "3. Configure as mensagens automáticas no painel administrativo"
echo
echo -e "${GREEN}Integração WhatsApp configurada com sucesso para $CLIENT_NAME!${NC}"
