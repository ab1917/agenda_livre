# Instruções para Execução dos Scripts SQL no Supabase

## Erros Identificados e Corrigidos

Os seguintes erros foram identificados e corrigidos:

1. **Erro inicial:** `42601: syntax error at or near "\"` 
   - O comando `\i` é específico do cliente `psql` e não funciona no SQL Editor do Supabase
   - Os comandos `PRINT` não são válidos no PostgreSQL/Supabase

2. **Erro de constraint:** `42601: syntax error at or near "NOT"`
   - A sintaxe `ADD CONSTRAINT IF NOT EXISTS` não é suportada no PostgreSQL
   - Corrigido usando `DROP CONSTRAINT IF EXISTS` seguido de `ADD CONSTRAINT`

## Scripts Corrigidos

Os seguintes arquivos foram corrigidos e estão prontos para execução:

1. `FIX_PAYMENT_SETTINGS_SCHEMA.sql` - Corrige o schema da tabela payment_settings
2. `ADD_PIX_COLUMNS.sql` - Adiciona colunas específicas para PIX

## Como Executar no Supabase

### Passo 1: Acessar o SQL Editor
1. Acesse o painel do Supabase
2. Vá para "SQL Editor" no menu lateral
3. Clique em "New query"

### Passo 2: Executar o Primeiro Script
1. Abra o arquivo `FIX_PAYMENT_SETTINGS_SCHEMA.sql`
2. Copie todo o conteúdo do arquivo
3. Cole no SQL Editor do Supabase
4. Clique em "Run" para executar
5. Verifique se não há erros na execução

### Passo 3: Executar o Segundo Script
1. Abra o arquivo `ADD_PIX_COLUMNS.sql`
2. Copie todo o conteúdo do arquivo
3. Cole no SQL Editor do Supabase (em uma nova query)
4. Clique em "Run" para executar
5. Verifique se não há erros na execução

## Ordem de Execução

**IMPORTANTE:** Execute os scripts nesta ordem:

1. **Primeiro:** `FIX_PAYMENT_SETTINGS_SCHEMA.sql`
2. **Segundo:** `ADD_PIX_COLUMNS.sql`

## Verificação da Execução

Após executar ambos os scripts, você pode verificar se tudo foi aplicado corretamente executando:

```sql
-- Verificar estrutura da tabela
SELECT 
  column_name, 
  data_type, 
  is_nullable, 
  column_default
FROM information_schema.columns 
WHERE table_name = 'payment_settings' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- Verificar constraints
SELECT 
  conname as constraint_name,
  contype as constraint_type,
  pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint 
WHERE conrelid = 'payment_settings'::regclass
ORDER BY conname;
```

## O que os Scripts Fazem

### FIX_PAYMENT_SETTINGS_SCHEMA.sql
- Atualiza a constraint do provider para aceitar 'pix' e 'pagbank'
- Adiciona colunas de configuração de juros
- Adiciona constraints de validação
- Define valores padrão para registros existentes

### ADD_PIX_COLUMNS.sql
- Adiciona colunas específicas para PIX (`pix_key` e `pix_key_type`)
- Migra dados existentes de PIX para as novas colunas
- Mantém compatibilidade com o código existente

## Após a Execução

Depois de executar os scripts com sucesso:

1. As configurações de pagamento PIX e PagBank funcionarão corretamente
2. O componente PaymentSettings.tsx já está atualizado para usar os novos campos
3. O hook usePaymentSettings.ts já está preparado para os novos campos
4. Teste o fluxo completo de configuração de pagamentos

## Suporte

Se encontrar algum erro durante a execução:

1. Verifique se está executando no SQL Editor do Supabase
2. Certifique-se de que está executando os scripts na ordem correta
3. Verifique se há mensagens de erro específicas no console do Supabase
4. Consulte a documentação `CREDENCIAIS_FLUXO_ANALISE.md` para mais detalhes sobre as correções implementadas