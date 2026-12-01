# Correção dos Erros: accepts_boleto e accepts_pix Columns Not Found

## Problema
Os erros `Could not find the 'accepts_boleto' column of 'payment_settings' in the schema cache` e `Could not find the 'accepts_pix' column of 'payment_settings' in the schema cache` indicam que a tabela `payment_settings` no banco de dados Supabase não possui essas colunas.

## Solução

### Opção 1: Comando SQL Rápido (Recomendado)

1. Acesse o Dashboard do Supabase:
   ```
   https://supabase.com/dashboard/project/oujlbmfqsgwsxddgualz/sql
   ```

2. Cole e execute estes comandos SQL:
   ```sql
   -- Adicionar coluna accepts_boleto
   ALTER TABLE payment_settings ADD COLUMN IF NOT EXISTS accepts_boleto BOOLEAN DEFAULT false;
   
   -- Adicionar coluna accepts_pix
   ALTER TABLE payment_settings ADD COLUMN IF NOT EXISTS accepts_pix BOOLEAN DEFAULT true;
   ```

3. Verifique se as colunas foram adicionadas:
   ```sql
   SELECT column_name, data_type, column_default 
   FROM information_schema.columns 
   WHERE table_name = 'payment_settings' AND column_name IN ('accepts_boleto', 'accepts_pix');
   ```

### Opção 2: Scripts SQL Completos

**Para accepts_boleto:**
1. Execute o arquivo `fix_accepts_boleto_column.sql` no SQL Editor do Supabase
2. Comando para ver as instruções: `node fix-accepts-boleto.cjs`

**Para accepts_pix:**
1. Execute o arquivo `fix_accepts_pix_column.sql` no SQL Editor do Supabase
2. Comando para ver as instruções: `node fix-accepts-pix.cjs`

### Opção 3: Recriar Tabela Completa

1. Execute o arquivo `PAYMENT_SETTINGS_SQL.sql` no SQL Editor do Supabase
2. Este script recria a tabela com todas as colunas necessárias

## Verificação

Após executar qualquer uma das opções acima:

1. Teste as configurações de pagamento na aplicação
2. Os erros `accepts_boleto column not found` e `accepts_pix column not found` devem ser resolvidos
3. As funcionalidades de aceitar boleto e PIX devem funcionar corretamente

## Arquivos Relacionados

**Para accepts_boleto:**
- `fix_accepts_boleto_column.sql` - Script para adicionar a coluna
- `fix-accepts-boleto.cjs` - Script Node.js com instruções

**Para accepts_pix:**
- `fix_accepts_pix_column.sql` - Script para adicionar a coluna
- `fix-accepts-pix.cjs` - Script Node.js com instruções

**Geral:**
- `PAYMENT_SETTINGS_SQL.sql` - Estrutura completa da tabela
- `create-payment-settings-table.cjs` - Script para criar a tabela completa

## Estrutura Esperada da Tabela

A tabela `payment_settings` deve ter as seguintes colunas:

- `id` (UUID, PRIMARY KEY)
- `professional_id` (UUID, NOT NULL)
- `provider` (TEXT, NOT NULL)
- `access_token` (TEXT, NOT NULL)
- `public_key` (TEXT)
- `webhook_url` (TEXT)
- `webhook_secret` (TEXT)
- `is_active` (BOOLEAN, DEFAULT true)
- `max_installments` (INTEGER, DEFAULT 12)
- `accepts_credit_card` (BOOLEAN, DEFAULT true)
- `accepts_pix` (BOOLEAN, DEFAULT true)
- `accepts_boleto` (BOOLEAN, DEFAULT false) ← **Esta coluna estava faltando**
- `accepts_pix` (BOOLEAN, DEFAULT true) ← **Esta coluna também pode estar faltando**
- `created_at` (TIMESTAMP WITH TIME ZONE)
- `updated_at` (TIMESTAMP WITH TIME ZONE)