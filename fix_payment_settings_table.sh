#!/bin/bash

# Script para adicionar a coluna webhook_secret à tabela payment_settings
# Execute este script para corrigir a estrutura da tabela

echo "🔧 Adicionando coluna webhook_secret à tabela payment_settings..."

# Carregar variáveis de ambiente
source .env

# Extrair informações da URL do banco
DB_URL="$DIRECT_URL"

# Executar SQL para adicionar a coluna
psql "$DB_URL" << EOF
-- Adicionar a coluna webhook_secret se ela não existir
ALTER TABLE payment_settings 
ADD COLUMN IF NOT EXISTS webhook_secret TEXT;

-- Adicionar comentário para documentação
COMMENT ON COLUMN payment_settings.webhook_secret IS 'Segredo para validar webhooks';

-- Verificar se a coluna foi adicionada
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'payment_settings' 
AND column_name = 'webhook_secret';

EOF

echo "✅ Coluna webhook_secret adicionada com sucesso!"