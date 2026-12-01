-- ============================================================================
-- SCRIPT PARA ATUALIZAR PRICE IDs DO STRIPE NO SUPABASE
-- ============================================================================
-- Este script atualiza os Price IDs do Stripe na tabela public.plans
-- Execute este script no Supabase Dashboard > SQL Editor
-- ============================================================================

-- ============================================================================
-- 1. VERIFICAR ESTRUTURA ATUAL DA TABELA
-- ============================================================================

-- Verificar dados atuais da tabela plans
SELECT 
  code,
  name,
  price,
  stripe_price_id
FROM public.plans 
WHERE code IN ('FREE', 'START', 'PRO', 'SUPER_PLUS')
ORDER BY 
  CASE code 
    WHEN 'FREE' THEN 1
    WHEN 'START' THEN 2
    WHEN 'PRO' THEN 3
    WHEN 'SUPER_PLUS' THEN 4
  END;

-- ============================================================================
-- 2. ATUALIZAR PRICE IDs MENSAIS
-- ============================================================================

-- Atualizar plano START com Price ID mensal correto (do .env)
UPDATE public.plans 
SET 
  stripe_price_id = 'price_1RfWk0E6J8OSZPHghr0N7YMy',
  price = 24.90,
  updated_at = NOW()
WHERE code = 'START';

-- Atualizar plano PRO com Price ID mensal correto (do .env)
UPDATE public.plans 
SET 
  stripe_price_id = 'price_1RfWk0E6J8OSZPHgal89rE2W',
  price = 79.90,
  updated_at = NOW()
WHERE code = 'PRO';

-- Atualizar plano SUPER_PLUS com Price ID mensal correto (do .env)
UPDATE public.plans 
SET 
  stripe_price_id = 'price_1RfWk1E6J8OSZPHguOjga8um',
  price = 159.90,
  updated_at = NOW()
WHERE code = 'SUPER_PLUS';

-- Verificar se os Price IDs mensais foram atualizados corretamente
SELECT code, name, price, stripe_price_id 
FROM public.plans 
WHERE code IN ('START', 'PRO', 'SUPER_PLUS')
ORDER BY 
  CASE code 
    WHEN 'START' THEN 1
    WHEN 'PRO' THEN 2
    WHEN 'SUPER_PLUS' THEN 3
  END;

-- ============================================================================
-- 3. ADICIONAR COLUNA PARA PRICE IDs ANUAIS
-- ============================================================================

-- Adicionar coluna para Price IDs anuais se não existir
ALTER TABLE public.plans 
ADD COLUMN IF NOT EXISTS stripe_yearly_price_id TEXT;

-- Adicionar coluna para preço anual se não existir
ALTER TABLE public.plans 
ADD COLUMN IF NOT EXISTS yearly_price DECIMAL(10,2);

-- ============================================================================
-- 4. ATUALIZAR PRICE IDs ANUAIS
-- ============================================================================

-- Atualizar plano START com Price ID anual
UPDATE public.plans 
SET 
  stripe_yearly_price_id = 'price_1RneV7E6J8OSZPHgni2EsjoS',
  yearly_price = 249.00,
  updated_at = NOW()
WHERE code = 'START';

-- Atualizar plano PRO com Price ID anual
UPDATE public.plans 
SET 
  stripe_yearly_price_id = 'price_1RneV8E6J8OSZPHgaUohq7YS',
  yearly_price = 799.00,
  updated_at = NOW()
WHERE code = 'PRO';

-- Atualizar plano SUPER_PLUS com Price ID anual
UPDATE public.plans 
SET 
  stripe_yearly_price_id = 'price_1RneV9E6J8OSZPHgUyOpfFYA',
  yearly_price = 1599.00,
  updated_at = NOW()
WHERE code = 'SUPER_PLUS';

-- ============================================================================
-- 5. VERIFICAR ATUALIZAÇÕES APLICADAS
-- ============================================================================

-- Verificar todos os dados atualizados
SELECT 
  code,
  name,
  price as monthly_price,
  yearly_price,
  stripe_price_id as monthly_price_id,
  stripe_yearly_price_id as yearly_price_id,
  updated_at
FROM public.plans 
WHERE code IN ('FREE', 'START', 'PRO', 'SUPER_PLUS')
ORDER BY 
  CASE code 
    WHEN 'FREE' THEN 1
    WHEN 'START' THEN 2
    WHEN 'PRO' THEN 3
    WHEN 'SUPER_PLUS' THEN 4
  END;

-- ============================================================================
-- 6. CONFIGURAR VARIÁVEIS DE AMBIENTE NO SUPABASE
-- ============================================================================

/*
Após executar este script, configure as seguintes variáveis de ambiente 
no Supabase Dashboard > Settings > Environment Variables:

1. STRIPE_SECRET_KEY (use o valor do seu .env)
2. STRIPE_PUBLISHABLE_KEY (use o valor do seu .env)
3. STRIPE_WEBHOOK_SECRET (use o valor do seu .env)

-- Price IDs Mensais
4. STRIPE_START_PRICE_ID=price_1RfWk0E6J8OSZPHghr0N7YMy
5. STRIPE_PRO_PRICE_ID=price_1RfWk0E6J8OSZPHgal89rE2W
6. STRIPE_SUPER_PLUS_PRICE_ID=price_1RfWk1E6J8OSZPHguOjga8um

-- Price IDs Anuais
7. STRIPE_START_YEARLY_PRICE_ID=price_1RneV7E6J8OSZPHgni2EsjoS
8. STRIPE_PRO_YEARLY_PRICE_ID=price_1RneV8E6J8OSZPHgaUohq7YS
9. STRIPE_SUPER_PLUS_YEARLY_PRICE_ID=price_1RneV9E6J8OSZPHgUyOpfFYA
*/

-- ============================================================================
-- 7. RESULTADO ESPERADO
-- ============================================================================

/*
✅ APÓS EXECUTAR ESTE SCRIPT:

1. Tabela public.plans atualizada com Price IDs corretos
2. Preços mensais e anuais configurados
3. Colunas stripe_yearly_price_id e yearly_price adicionadas
4. Sistema pronto para processar pagamentos mensais e anuais

📊 PREÇOS CONFIGURADOS:
- START: R$ 24,90/mês ou R$ 249,00/ano (economia de 16,7%)
- PRO: R$ 79,90/mês ou R$ 799,00/ano (economia de 16,7%)
- SUPER_PLUS: R$ 159,90/mês ou R$ 1.599,00/ano (economia de 16,7%)

🔗 PRICE IDs MAPEADOS:
- Mensais: price_1RfWk0E6J8OSZPHghr0N7YMy, price_1RfWk0E6J8OSZPHgal89rE2W, price_1RfWk1E6J8OSZPHguOjga8um
- Anuais: price_1RneV7E6J8OSZPHgni2EsjoS, price_1RneV8E6J8OSZPHgaUohq7YS, price_1RneV9E6J8OSZPHgUyOpfFYA
*/

-- ============================================================================
-- SCRIPT CONCLUÍDO
-- ============================================================================