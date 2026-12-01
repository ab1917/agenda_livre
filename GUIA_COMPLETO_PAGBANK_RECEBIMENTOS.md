# 🏦 Guia Completo: PagBank para Receber Pagamentos dos Clientes

## 📋 Índice
1. [Visão Geral](#visão-geral)
2. [Arquitetura Atual](#arquitetura-atual)
3. [Fluxo de Integração](#fluxo-de-integração)
4. [Configuração Inicial](#configuração-inicial)
5. [Onboarding do Profissional](#onboarding-do-profissional)
6. [Criação de Pagamentos](#criação-de-pagamentos)
7. [Webhooks e Notificações](#webhooks-e-notificações)
8. [Testes](#testes)
9. [Troubleshooting](#troubleshooting)

---

## 🎯 Visão Geral

O VocêAgenda já possui uma integração completa com o PagBank que permite:

✅ **OAuth Connect**: Profissionais conectam suas contas PagBank via OAuth  
✅ **Pagamentos PIX**: Geração de QR Code e código copia-e-cola  
✅ **Cartão de Crédito**: Processamento de cartões com link de pagamento  
✅ **Webhooks**: Atualização automática de status via notificações do PagBank  
✅ **Split de Pagamento**: Valor vai direto para a conta do profissional  

### Modelo de Negócio

- **Sem comissão da plataforma**: O valor vai 100% para o profissional
- **Taxas do PagBank**: Aplicadas diretamente pelo PagBank (não pela plataforma)
- **Marketplace**: Cada profissional tem sua própria conta PagBank conectada

---

## 🏗️ Arquitetura Atual

### Componentes Implementados

```
Frontend (React/TypeScript)
├── PagBankSettingsForm.tsx      → Formulário de configuração
├── PagBankService.ts             → Service layer para API
└── PublicBooking.tsx             → Página de agendamento público

Backend (Supabase Edge Functions)
├── pagbank-oauth/                → OAuth Connect (autorização)
├── pagbank-payment/              → Criação de pagamentos
└── pagbank-webhook/              → Processamento de webhooks

Database (PostgreSQL)
├── payment_settings              → Configurações por profissional
├── payments                      → Registro de transações
└── appointments                  → Agendamentos vinculados
```

### Fluxo de Dados

```mermaid
graph LR
    A[Cliente] -->|Agenda| B[PublicBooking]
    B -->|Cria Pagamento| C[pagbank-payment]
    C -->|API| D[PagBank API]
    D -->|Webhook| E[pagbank-webhook]
    E -->|Atualiza| F[Database]
    F -->|Confirma| G[WhatsApp n8n]
```

---

## ⚙️ Configuração Inicial

### 1. Criar Conta de Desenvolvedor

1. Acesse: https://dev.pagbank.com.br
2. Crie uma conta de desenvolvedor
3. Obtenha suas credenciais:
   - **Client ID** (produção)
   - **Client Secret** (produção)
   - **Client ID Sandbox** (testes)
   - **Client Secret Sandbox** (testes)

### 2. Configurar Variáveis de Ambiente

Adicione no Supabase Dashboard → Project Settings → Edge Functions → Secrets:

```bash
# PagBank Produção
PAGBANK_CLIENT_ID=seu_client_id_producao
PAGBANK_CLIENT_SECRET=seu_client_secret_producao
PAGBANK_SANDBOX=false

# PagBank Sandbox (para testes)
# PAGBANK_CLIENT_ID=seu_client_id_sandbox
# PAGBANK_CLIENT_SECRET=seu_client_secret_sandbox
# PAGBANK_SANDBOX=true

# URLs
APP_URL=https://voceagenda.app
SUPABASE_URL=https://dxurcwpunwrzispdckdh.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sua_service_role_key

# n8n (para confirmações WhatsApp)
N8N_URL=https://n8n.ab7digital.com.br
N8N_API_KEY=ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd
```

### 3. Configurar Redirect URI no PagBank

No painel do PagBank Developer:

1. Vá em **Aplicações** → Sua aplicação
2. Adicione a **Redirect URI**:
   ```
   https://voceagenda.app/app/pagbank/callback
   ```
3. Configure os **Scopes**:
   - `payments.create`
   - `payments.read`
   - `payments.refund`

### 4. Configurar Webhook no PagBank

1. No painel PagBank, vá em **Webhooks**
2. Adicione a URL:
   ```
   https://dxurcwpunwrzispdckdh.supabase.co/functions/v1/pagbank-webhook
   ```
3. Selecione os eventos:
   - `CHARGE.PAID`
   - `CHARGE.AUTHORIZED`
   - `CHARGE.DECLINED`
   - `CHARGE.CANCELLED`
   - `CHARGE.REFUNDED`

---

## 👤 Onboarding do Profissional

### Fluxo de Conexão OAuth

```typescript
// 1. Profissional clica em "Conectar com PagBank"
// PagBankSettingsForm.tsx → handleConnect()

const handleConnect = async () => {
  // Chama Edge Function para gerar URL de autorização
  const res = await fetch(`${SUPABASE_URL}/functions/v1/pagbank-oauth?action=authorize`, {
    method: 'POST',
    body: JSON.stringify({ professional_id: professionalId }),
  });
  
  const { auth_url } = await res.json();
  
  // Redireciona para o PagBank
  window.location.href = auth_url;
};

// 2. PagBank redireciona de volta com code
// PagBankCallbackPage.tsx processa o callback

// 3. Edge Function troca code por access_token
// pagbank-oauth/index.ts → action=callback

// 4. Token é salvo no banco de dados
// payment_settings.access_token
```

### Dados Salvos no Banco

```sql
-- payment_settings
{
  professional_id: UUID,
  provider: 'pagbank',
  access_token: 'token_oauth_do_profissional',
  mp_refresh_token: 'refresh_token',
  mp_token_expires_at: '2026-12-31T23:59:59Z',
  mp_user_id: 'account_id_pagbank',
  mp_connected: true,
  is_active: true,
  accepts_pix: true,
  accepts_credit_card: true,
  accepts_cash: true,
  require_payment: false,
  charge_type: 'full', -- ou 'deposit'
  deposit_percentage: 50
}
```

---

## 💳 Criação de Pagamentos

### Fluxo de Pagamento

```typescript
// 1. Cliente preenche formulário de agendamento
// PublicBooking.tsx

// 2. Frontend chama PagBankService
import { PagBankService } from '@/services/payment/providers/PagBankService';

const pagbankService = new PagBankService();

const paymentRequest = {
  professionalId: 'uuid-do-profissional',
  appointmentId: 'uuid-do-agendamento',
  amount: 150.00, // R$ 150,00
  description: 'Consulta com Dr. João',
  paymentMethod: 'pix', // ou 'credit_card'
  clientData: {
    name: 'Maria Silva',
    email: 'maria@example.com',
    phone: '11999999999'
  }
};

const response = await pagbankService.createPayment(paymentRequest);

// 3. Response contém:
{
  success: true,
  paymentId: 'uuid-interno',
  paymentLink: 'https://pagbank.com/checkout/...' // para cartão
  qrCode: 'data:image/png;base64,...', // para PIX
  qrCodeText: '00020126...', // código copia-e-cola PIX
}
```

### Edge Function: pagbank-payment

```typescript
// supabase/functions/pagbank-payment/index.ts

// 1. Busca token do profissional
const { data: settings } = await supabase
  .from('payment_settings')
  .select('access_token')
  .eq('professional_id', professionalId)
  .eq('provider', 'pagbank')
  .single();

// 2. Cria registro interno
const { data: paymentRecord } = await supabase
  .from('payments')
  .insert({
    professional_id: professionalId,
    booking_id: appointmentId,
    provider: 'pagbank',
    amount: amount,
    payment_method: 'pix',
    status: 'pending'
  })
  .select('id')
  .single();

// 3. Chama API do PagBank
const pbPayload = {
  reference_id: paymentRecord.id,
  customer: {
    name: clientName,
    email: clientEmail,
    tax_id: '00000000000'
  },
  items: [{
    name: description,
    quantity: 1,
    unit_amount: amount * 100 // centavos
  }],
  charges: [{
    payment_method: {
      type: 'PIX',
      pix: {
        expiration_date: new Date(Date.now() + 30 * 60 * 1000).toISOString()
      }
    }
  }],
  notification_urls: [webhookUrl]
};

const response = await fetch('https://api.pagseguro.com/orders', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${settings.access_token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(pbPayload)
});

// 4. Retorna dados do pagamento
return {
  paymentId: paymentRecord.id,
  qrCode: response.charges[0].payment_method.pix.qr_code_image,
  qrCodeText: response.charges[0].payment_method.pix.qr_code
};
```

---

## 🔔 Webhooks e Notificações

### Processamento de Webhook

```typescript
// supabase/functions/pagbank-webhook/index.ts

// 1. PagBank envia notificação
const event = await req.json();

// 2. Extrai dados
const chargeStatus = event.charges?.[0]?.status; // PAID, DECLINED, etc
const referenceId = event.reference_id; // ID interno do pagamento

// 3. Mapeia status
const statusMap = {
  PAID: 'approved',
  AUTHORIZED: 'pending',
  DECLINED: 'rejected',
  CANCELLED: 'cancelled',
  REFUNDED: 'refunded'
};

const internalStatus = statusMap[chargeStatus];

// 4. Atualiza pagamento
await supabase
  .from('payments')
  .update({ 
    status: internalStatus,
    paid_at: internalStatus === 'approved' ? new Date().toISOString() : null
  })
  .eq('id', referenceId);

// 5. Atualiza agendamento
await supabase
  .from('appointments')
  .update({ 
    status: 'confirmed',
    payment_status: 'paid'
  })
  .eq('payment_id', referenceId);

// 6. Dispara confirmação WhatsApp
await triggerWhatsAppConfirmation(appointmentId);
```

### Eventos do PagBank

| Evento PagBank | Status Interno | Ação |
|----------------|----------------|------|
| `PAID` | `approved` | Confirma agendamento + WhatsApp |
| `AUTHORIZED` | `pending` | Aguarda captura |
| `DECLINED` | `rejected` | Cancela agendamento |
| `CANCELLED` | `cancelled` | Cancela agendamento |
| `REFUNDED` | `refunded` | Marca como reembolsado |

---

## 🧪 Testes

### Ambiente Sandbox

1. Configure `PAGBANK_SANDBOX=true`
2. Use credenciais de sandbox
3. Cartões de teste:
   ```
   Aprovado: 4111 1111 1111 1111
   Recusado: 4000 0000 0000 0002
   CVV: 123
   Validade: 12/2030
   ```

### Testar Fluxo Completo

```bash
# 1. Conectar conta (OAuth)
# Acesse: https://voceagenda.app/app/settings/payment
# Clique em "Conectar com PagBank"

# 2. Criar agendamento com pagamento
# Acesse: https://voceagenda.app/book/[slug-do-profissional]
# Preencha formulário e escolha PIX ou Cartão

# 3. Verificar webhook
# Monitore logs no Supabase Dashboard → Edge Functions → pagbank-webhook
```

### Monitorar Logs

```bash
# Ver logs da Edge Function
supabase functions logs pagbank-payment --project-ref dxurcwpunwrzispdckdh

# Ver logs do webhook
supabase functions logs pagbank-webhook --project-ref dxurcwpunwrzispdckdh
```

---

## 🔧 Troubleshooting

### Erro: "PagBank não configurado"

**Causa**: Profissional não conectou conta PagBank  
**Solução**: Ir em Configurações → Pagamentos → Conectar com PagBank

### Erro: "Token expirado"

**Causa**: Access token OAuth expirou  
**Solução**: Implementar refresh token (TODO)

```typescript
// TODO: Implementar renovação automática de token
async function refreshPagBankToken(professionalId: string) {
  const { data: settings } = await supabase
    .from('payment_settings')
    .select('mp_refresh_token')
    .eq('professional_id', professionalId)
    .single();
    
  const response = await fetch('https://api.pagseguro.com/oauth2/token', {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: settings.mp_refresh_token,
      client_id: PAGBANK_CLIENT_ID
    })
  });
  
  const { access_token, expires_in } = await response.json();
  
  await supabase
    .from('payment_settings')
    .update({
      access_token,
      mp_token_expires_at: new Date(Date.now() + expires_in * 1000).toISOString()
    })
    .eq('professional_id', professionalId);
}
```

### Webhook não está chegando

1. Verifique URL no painel PagBank
2. Teste manualmente:
   ```bash
   curl -X POST https://dxurcwpunwrzispdckdh.supabase.co/functions/v1/pagbank-webhook \
     -H "Content-Type: application/json" \
     -d '{
       "reference_id": "uuid-do-pagamento",
       "charges": [{
         "status": "PAID"
       }]
     }'
   ```

### PIX não gera QR Code

**Causa**: Resposta da API não contém `qr_code_image`  
**Solução**: Verificar logs e estrutura da resposta

```typescript
// Adicionar log detalhado
console.log('PagBank response:', JSON.stringify(pbData, null, 2));
```

---

## 📊 Métricas e Monitoramento

### Queries Úteis

```sql
-- Total de pagamentos por status
SELECT status, COUNT(*), SUM(amount) as total
FROM payments
WHERE provider = 'pagbank'
GROUP BY status;

-- Profissionais com PagBank ativo
SELECT p.name, ps.mp_connected, ps.is_active
FROM professionals p
JOIN payment_settings ps ON ps.professional_id = p.id
WHERE ps.provider = 'pagbank';

-- Taxa de conversão de pagamentos
SELECT 
  COUNT(*) FILTER (WHERE status = 'approved') * 100.0 / COUNT(*) as taxa_aprovacao
FROM payments
WHERE provider = 'pagbank'
AND created_at > NOW() - INTERVAL '30 days';
```

---

## 🚀 Próximos Passos

### Melhorias Sugeridas

1. **Refresh Token Automático**: Renovar token antes de expirar
2. **Split de Pagamento**: Implementar comissão da plataforma
3. **Parcelamento**: Suporte a múltiplas parcelas no cartão
4. **Boleto**: Adicionar método de pagamento boleto
5. **Relatórios**: Dashboard de transações para profissionais
6. **Reembolsos**: Interface para processar estornos

### Documentação Oficial

- 📘 API Reference: https://dev.pagbank.com.br/reference
- 🔗 OAuth Connect: https://dev.pagbank.com.br/docs/connect
- 💳 Charges API: https://dev.pagbank.com.br/reference/charges
- 🔔 Webhooks: https://dev.pagbank.com.br/docs/webhooks

---

## ✅ Checklist de Implementação

- [x] Criar conta de desenvolvedor PagBank
- [x] Configurar variáveis de ambiente
- [x] Implementar OAuth Connect
- [x] Criar Edge Function de pagamento
- [x] Implementar webhook handler
- [x] Testar fluxo PIX
- [x] Testar fluxo Cartão
- [ ] Implementar refresh token
- [ ] Adicionar split de pagamento
- [ ] Implementar parcelamento
- [ ] Criar dashboard de transações

---

**Última atualização**: 02/03/2026  
**Versão**: 1.0.0  
**Autor**: AB7DIGITAL
