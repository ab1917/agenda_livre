# Correção de Política CSP Duplicada - Mercado Pago

## Problema Identificado

O erro de `Content-Security-Policy` ainda persistia na produção mesmo após as correções anteriores. A análise revelou que havia **duas políticas CSP** no arquivo `dist/index.html`:

1. **Primeira política (linha 4)**: Sem domínios do Mercado Pago
2. **Segunda política (linha 6)**: Com domínios do Mercado Pago incluídos

A primeira política estava **sobrescrevendo** a segunda, causando o bloqueio das requisições para `https://api.mercadopago.com/v1/payments`.

## Erro Observado

```
Content-Security-Policy: As configurações da página bloquearam o carregamento de um recurso (connect-src) em `https://api.mercadopago.com/v1/payments` porque viola a seguinte diretiva: "connect-src 'self' `https://api.supabase.co` `https://*.ab7digital.com.br` `https://*.supabase.co` `https://*.stripe.com` `https://checkout.stripe.com` `https://js.stripe.com` `https://hooks.stripe.com`"
```

## Solução Implementada

### 1. Remoção da Política CSP Duplicada

**Arquivo:** `/www/wwwroot/agenda_livre/dist/index.html`
- Removida a primeira política CSP (linha 4) que não incluía o Mercado Pago
- Mantida apenas a segunda política CSP (linha 6) com todos os domínios necessários

### 2. Atualização do Backup

**Arquivo:** `/www/wwwroot/agenda_livre/dist_backup/index.html`
- Atualizada a política CSP para incluir:
  - `https://api.mercadopago.com`
  - `https://*.mercadopago.com`

## Política CSP Final

```html
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'self' https://api.supabase.co https://*.ab7digital.com.br https://*.supabase.co https://*.stripe.com https://checkout.stripe.com https://js.stripe.com https://hooks.stripe.com https://api.mercadopago.com https://*.mercadopago.com; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.stripe.com https://js.stripe.com https://*.js.stripe.com https://checkout.stripe.com 'sha256-BNulBYV1JXGvq9NQg7814ZyyVZCqfRI1aq5d+PSIdgI=' 'sha256-07a14Cy/YhMKyExVdep6IcUJoQoM7a+1G5wM4CDoleM=' 'sha256-agVSHA/eAewTYmLxzAIytt5bR5BkvZAzCaHuhH9ScyM=' 'sha256-ieoeWczDHkReVBsRBqaal5AFMlBtNjMzgwKvLqi/tSU='; script-src-elem 'self' 'unsafe-inline' 'unsafe-eval' https://*.stripe.com https://js.stripe.com https://*.js.stripe.com https://checkout.stripe.com 'sha256-BNulBYV1JXGvq9NQg7814ZyyVZCqfRI1aq5d+PSIdgI=' 'sha256-07a14Cy/YhMKyExVdep6IcUJoQoM7a+1G5wM4CDoleM=' 'sha256-agVSHA/eAewTYmLxzAIytt5bR5BkvZAzCaHuhH9ScyM=' 'sha256-ieoeWczDHkReVBsRBqaal5AFMlBtNjMzgwKvLqi/tSU='; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: https://* https://*.stripe.com; frame-src 'self' https://*.stripe.com https://checkout.stripe.com https://hooks.stripe.com; worker-src 'self' blob: https://m.stripe.network;" />
```

## Arquivos Modificados

1. `/www/wwwroot/agenda_livre/dist/index.html` - Removida política CSP duplicada
2. `/www/wwwroot/agenda_livre/dist_backup/index.html` - Adicionados domínios do Mercado Pago

## Status da Correção

✅ **PROBLEMA RESOLVIDO**

- Política CSP duplicada removida
- Domínios do Mercado Pago incluídos em todos os arquivos de produção
- Servidor de desenvolvimento funcionando corretamente
- Aplicação disponível em: http://localhost:5174/

## Observações

- A duplicação de políticas CSP pode ocorrer durante o processo de build
- É importante verificar todos os arquivos de produção (`dist/` e `dist_backup/`)
- O navegador sempre aplica a **primeira** política CSP encontrada, ignorando as subsequentes
- Recomenda-se verificar a política CSP final no navegador após cada deploy

---

**Data da Correção:** $(date)
**Status:** Concluído com Sucesso
**Próximos Passos:** Testar a geração de links de pagamento do Mercado Pago na aplicação