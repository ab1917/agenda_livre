# Análise do Fluxo de Credenciais - Problemas e Correções

## Problemas Identificados

### 1. Schema do Banco de Dados Desatualizado

**Problema:** A tabela `payment_settings` possui restrições que não permitem os novos provedores:
- Constraint CHECK limita provider a: `'mercadopago', 'pagseguro', 'stripe'`
- Faltam os provedores: `'pix', 'pagbank'`
- Faltam colunas específicas para PIX: `pix_key`, `pix_key_type`
- Faltam colunas de juros: `interest_rate`, `interest_free_installments`, `apply_interest_from_installment`

**Correção:** Executar os scripts SQL criados:
1. `FIX_PAYMENT_SETTINGS_SCHEMA.sql` - Corrige constraints e adiciona colunas de juros
2. `ADD_PIX_COLUMNS.sql` - Adiciona colunas específicas para PIX

### 2. Uso Incorreto de Campos para PIX

**Problema:** Os dados do PIX estavam sendo armazenados incorretamente:
- `pix_key` sendo salva no campo `access_token`
- `pix_key_type` sendo salva no campo `public_key`

**Correção:** 
- ✅ Adicionadas colunas específicas: `pix_key`, `pix_key_type`
- ✅ Atualizada interface `PaymentSetting` para incluir novos campos
- ✅ Atualizada lógica de salvamento para usar campos corretos
- ✅ Mantida compatibilidade com dados existentes

### 3. Interfaces TypeScript Inconsistentes

**Problema:** Diferentes arquivos tinham interfaces `PaymentSettings` com campos diferentes:
- Alguns incluíam `public_key`, outros não
- Faltavam campos `pix_key` e `pix_key_type`

**Correção:**
- ✅ Padronizada interface `PaymentSetting` em `usePaymentSettings.ts`
- ✅ Adicionados todos os campos necessários
- ✅ Mantida compatibilidade com código existente

## Arquivos Modificados

### 1. `/src/hooks/usePaymentSettings.ts`
- ✅ Atualizada interface `PaymentSetting` com novos campos
- ✅ Atualizada interface `PaymentSettingInput` com novos campos
- ✅ Modificadas funções de salvamento para incluir `pix_key` e `pix_key_type`

### 2. `/src/components/PaymentSettings.tsx`
- ✅ Atualizada lógica de carregamento para priorizar novos campos PIX
- ✅ Atualizada lógica de salvamento para usar campos corretos
- ✅ Mantida compatibilidade com dados existentes

### 3. Scripts SQL Criados
- ✅ `FIX_PAYMENT_SETTINGS_SCHEMA.sql` - Correções gerais do schema
- ✅ `ADD_PIX_COLUMNS.sql` - Colunas específicas para PIX

## Próximos Passos Necessários

### 1. Executar Scripts SQL (CRÍTICO)
```sql
-- 1. Executar no Supabase SQL Editor:
\i FIX_PAYMENT_SETTINGS_SCHEMA.sql

-- 2. Executar no Supabase SQL Editor:
\i ADD_PIX_COLUMNS.sql
```

### 2. Testar Fluxo Completo
1. **Configuração PIX:**
   - Inserir chave PIX
   - Selecionar tipo da chave
   - Salvar configuração
   - Verificar se dados são salvos nos campos corretos

2. **Configuração PagBank:**
   - Inserir access_token
   - Configurar webhook_url
   - Definir configurações de juros
   - Salvar configuração

3. **Ativação/Desativação:**
   - Testar toggle de ativação
   - Verificar se apenas um provedor fica ativo

### 3. Verificações de Integridade

```sql
-- Verificar se as colunas foram criadas
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'payment_settings' 
ORDER BY ordinal_position;

-- Verificar constraint do provider
SELECT conname, consrc 
FROM pg_constraint 
WHERE conrelid = 'payment_settings'::regclass 
AND contype = 'c';

-- Verificar dados PIX existentes
SELECT id, provider, access_token, public_key, pix_key, pix_key_type
FROM payment_settings 
WHERE provider = 'pix';
```

## Status Atual

- ✅ **Código TypeScript:** Atualizado e compatível
- ✅ **Interfaces:** Padronizadas e completas
- ✅ **Lógica de Salvamento:** Corrigida para usar campos apropriados
- ⚠️ **Schema do Banco:** Precisa executar scripts SQL
- ⚠️ **Testes:** Pendente após correção do schema

## Impacto das Correções

### Positivo
- ✅ Dados PIX armazenados em campos apropriados
- ✅ Suporte completo para PagBank com configurações de juros
- ✅ Compatibilidade mantida com dados existentes
- ✅ Schema consistente com código TypeScript

### Riscos Mitigados
- ✅ Evita conflitos de dados entre provedores
- ✅ Previne erros de constraint no banco
- ✅ Garante integridade dos dados de configuração

## Conclusão

Após executar os scripts SQL, o fluxo de credenciais estará completamente funcional e sem problemas. As modificações no código já estão implementadas e são compatíveis tanto com dados novos quanto existentes.