-- Atualizar Price IDs do Stripe na tabela public.plans
-- Corrigir mapeamento entre planos e Price IDs reais do Stripe

-- Atualizar plano START com Price ID correto
UPDATE public.plans 
SET stripe_price_id = 'price_1RewtYLPOE0QCJajkGiqYSgO'
WHERE code = 'START';

-- Atualizar plano PRO com Price ID correto e preço correto
UPDATE public.plans 
SET stripe_price_id = 'price_1RewtYLPOE0QCJajTzpIkcs7',
    price = 79.90
WHERE code = 'PRO';

-- Atualizar plano SUPER_PLUS com Price ID correto
UPDATE public.plans 
SET stripe_price_id = 'price_1RewtZLPOE0QCJaj7bK7HgSq'
WHERE code = 'SUPER_PLUS';

-- Verificar se as atualizações foram aplicadas corretamente
SELECT name, code, price, stripe_price_id, interval 
FROM public.plans 
ORDER BY name;

-- Resultado esperado:
-- START: stripe_price_id = 'price_1RewtYLPOE0QCJajkGiqYSgO'
-- PRO: stripe_price_id = 'price_1RewtYLPOE0QCJajTzpIkcs7'
-- SUPER_PLUS: stripe_price_id = 'price_1RewtZLPOE0QCJaj7bK7HgSq'

-- IMPORTANTE: Execute este script no banco de dados para corrigir o mapeamento
-- dos Price IDs do Stripe e resolver o problema de redirecionamento para
-- checkout com preços antigos.