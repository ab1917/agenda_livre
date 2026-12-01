# Resolução do Problema de Preços Incorretos

## Problema Identificado

O usuário reportou que os preços na página de planos (`https://voceagenda.app/app/plans`) estão incorretos.

## Análise Realizada

### ✅ Frontend - Correto
Os arquivos do frontend já estão com os preços corretos:
- `src/pages/PlansPage.tsx`: ✅ Preços corretos
- `src/components/landing/PricingSection.tsx`: ✅ Preços corretos
- `src/config/stripe.ts`: ✅ Preços corretos

### ❌ Banco de Dados - Incorreto
O banco de dados ainda contém os preços antigos:
- **PRO**: R$ 79,90 (deveria ser R$ 59,90)
- **SUPER_PLUS**: R$ 159,90 (deveria ser R$ 99,90)

## Causa do Problema

O frontend foi corrigido anteriormente, mas o script SQL para atualizar o banco de dados não foi executado. A aplicação provavelmente está buscando os preços do banco de dados em algumas situações, causando a inconsistência.

## Solução

### 1. Executar Script SQL
Execute o arquivo `fix-database-prices.sql` no Supabase Dashboard:

```sql
-- Atualizar preço do plano PRO de R$ 79,90 para R$ 59,90
UPDATE public.plans 
SET 
  price = '59.90',
  updated_at = NOW()
WHERE code = 'PRO';

-- Atualizar preço do plano SUPER_PLUS de R$ 159,90 para R$ 99,90
UPDATE public.plans 
SET 
  price = '99.90',
  updated_at = NOW()
WHERE code = 'SUPER_PLUS';
```

### 2. Verificar Atualização
Após executar o script, verifique se os preços foram atualizados:

```sql
SELECT code, name, price, updated_at 
FROM public.plans 
ORDER BY code;
```

## Preços Finais Corretos

| Plano | Mensal | Anual |
|-------|--------|-------|
| FREE | R$ 0,00 | R$ 0,00 |
| START | R$ 29,90 | R$ 299,00 |
| PRO | R$ 59,90 | R$ 599,00 |
| SUPER_PLUS | R$ 99,90 | R$ 999,00 |

## Próximos Passos

1. ✅ Frontend corrigido
2. ⏳ **Executar script SQL no banco de dados**
3. ⏳ Verificar se os preços estão corretos na aplicação
4. ⏳ Testar o fluxo de checkout completo
5. ⏳ Verificar se os Price IDs do Stripe estão corretos

## Status

- **Frontend**: ✅ Corrigido
- **Banco de Dados**: ❌ Pendente execução do script SQL
- **Servidor de Desenvolvimento**: ✅ Rodando em http://localhost:5174/

---

**Nota**: Após executar o script SQL, os preços na página de planos deverão estar corretos.