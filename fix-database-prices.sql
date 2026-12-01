-- Atualizar preços dos planos na tabela public.plans
-- Corrigir preços conforme especificado:
-- Start: R$24.90/mês, R$299.00/ano
-- Pro: R$79.90/mês, R$799.00/ano  
-- Super Plus: R$159.90/mês, R$1599.00/ano

-- Atualizar plano START
UPDATE public.plans 
SET price = '24.90'
WHERE code = 'START';

-- Atualizar plano PRO
UPDATE public.plans 
SET price = '79.90'
WHERE code = 'PRO';

-- Atualizar plano SUPER_PLUS
UPDATE public.plans 
SET price = '159.90'
WHERE code = 'SUPER_PLUS';

-- Verificar se as atualizações foram aplicadas corretamente
SELECT name, code, price, interval 
FROM public.plans 
ORDER BY name;

-- Resultado esperado:
-- START: price = '24.90' (monthly)
-- PRO: price = '79.90' (monthly)
-- SUPER_PLUS: price = '159.90' (monthly)
