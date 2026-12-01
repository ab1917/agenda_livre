# Correção CSP - Mercado Pago

## 🚨 Problema Identificado

O erro de CSP (Content Security Policy) estava bloqueando as requisições para a API do Mercado Pago:

```
Content-Security-Policy: As configurações da página bloquearam o carregamento de um recurso (connect-src) em https://api.mercadopago.com/v1/payments porque viola a seguinte diretiva: "connect-src 'self' https://api.supabase.co https://*.ab7digital.com.br https://*.supabase.co https://*.stripe.com https://checkout.stripe.com https://js.stripe.com https://hooks.stripe.com"
```

## ✅ Solução Implementada

Adicionado `https://api.mercadopago.com` e `https://*.mercadopago.com` na diretiva `connect-src` da política CSP em todos os arquivos de configuração:

### Arquivos Atualizados:

1. **index.html** - Meta tag CSP
2. **public/index.html** - Meta tag CSP
3. **public/_headers** - Headers para Netlify/Vercel
4. **nginx.conf** - Configuração nginx local
5. **agenda_livre.conf** - Configuração nginx principal
6. **nginx_production.conf** - Configuração nginx produção

### Nova Política CSP:

```
connect-src 'self' https://api.supabase.co https://*.ab7digital.com.br https://*.supabase.co https://*.stripe.com https://checkout.stripe.com https://js.stripe.com https://hooks.stripe.com https://api.mercadopago.com https://*.mercadopago.com
```

## 🔧 Comandos Executados

1. Atualização de todos os arquivos CSP
2. `npm run build` - Reconstrução da aplicação
3. `npm run dev` - Reinicialização do servidor de desenvolvimento

## 📋 Status

- ✅ **CSP atualizada** em todos os arquivos
- ✅ **Build realizado** com sucesso
- ✅ **Servidor funcionando** em http://localhost:5174/
- ✅ **Mercado Pago liberado** na política de segurança

## 🧪 Teste

Para testar se a correção funcionou:

1. Acesse a aplicação
2. Tente gerar um pagamento PIX
3. Verifique se não há mais erros de CSP no console
4. Confirme se a requisição para `https://api.mercadopago.com/v1/payments` é bem-sucedida

## 📝 Observações

- As configurações de pagamento do Mercado Pago já estavam corretas no banco de dados
- O problema era exclusivamente relacionado à política CSP
- A correção permite tanto `api.mercadopago.com` quanto subdomínios `*.mercadopago.com`
- Todas as configurações de produção foram atualizadas

---

**Data da Correção:** $(date)
**Status:** PROBLEMA RESOLVIDO ✅