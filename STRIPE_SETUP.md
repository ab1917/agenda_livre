# Configuração do Stripe - Integração Client-Only

## Problema Identificado
O erro `IntegrationError: The Checkout client-only integration is not enabled` indica que a integração client-only do Stripe Checkout não está habilitada no Dashboard do Stripe.

## Solução

Para resolver este problema, você precisa habilitar a integração client-only no Dashboard do Stripe:

### Passo 1: Acessar o Dashboard do Stripe
1. Faça login em [dashboard.stripe.com](https://dashboard.stripe.com)
2. Certifique-se de estar no ambiente correto (Test ou Live)

### Passo 2: Navegar para as Configurações do Checkout
1. No menu lateral esquerdo, clique em **"Settings"** (Configurações)
2. Na seção **"Payments"**, clique em **"Checkout settings"**

### Passo 3: Habilitar a Integração Client-Only
1. Role a página até o final
2. Encontre a seção **"CLIENT-ONLY INTEGRATION"**
3. Clique no botão **"Enable Client-only integration"**
4. Leia o modal de informações e clique em **"Allow"**

### Passo 4: Adicionar o Domínio
1. Após habilitar, você verá um campo **"Domains"**
2. Adicione o domínio: `voceagenda.app`
3. Clique em **"Save"**

## Correções Realizadas no Código

### 1. IDs dos Planos Corrigidos
- **BASIC** → **START**
- **ENTERPRISE** → **SUPER_PLUS**

### 2. Preços Corrigidos na Página de Planos
- **Start**: R$ 24,90 → R$ 29,90 (mensal) | R$ 249,00 → R$ 299,00 (anual)
- **Pro**: R$ 79,90 → R$ 59,90 (mensal) | R$ 799,00 → R$ 599,00 (anual)
- **Super Plus**: R$ 149,90 → R$ 99,90 (mensal) | R$ 1499,00 → R$ 999,00 (anual)

### 3. Arquivos Atualizados
- `src/pages/PlansPage.tsx` - IDs e preços dos planos
- `src/components/SubscriptionProtectedRoute.tsx` - Mapeamento de níveis dos planos

## Verificação

Após realizar essas configurações:
1. O erro de integração client-only deve ser resolvido
2. Os preços na página de planos estarão consistentes com a configuração do Stripe
3. O checkout deve funcionar corretamente

## Observações Importantes

- A integração client-only é uma medida de segurança do Stripe
- É necessário pré-configurar os domínios autorizados
- Certifique-se de estar usando as chaves corretas (test/live) conforme o ambiente
- Os Price IDs no arquivo `stripe.ts` devem corresponder aos criados no Dashboard do Stripe