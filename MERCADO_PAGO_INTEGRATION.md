# Integração Mercado Pago - Agenda Livre

## Visão Geral

Este documento descreve a integração do Mercado Pago como provedor de pagamentos na plataforma Agenda Livre, permitindo que profissionais ofereçam PIX e cartão de crédito via Mercado Pago como alternativa ao PagBank.

## Funcionalidades Implementadas

### 1. Suporte a PIX via Mercado Pago
- Geração de códigos PIX seguindo o padrão EMV QR Code
- QR Code visual para escaneamento
- Código PIX copiável
- Tempo de expiração configurável (30 minutos)
- Verificação de status de pagamento

### 2. Suporte a Cartão de Crédito via Mercado Pago
- Redirecionamento para checkout do Mercado Pago
- Suporte a parcelamento
- Processamento seguro via Mercado Pago

### 3. Sistema de Priorização
- Mercado Pago tem prioridade sobre PagBank quando ambos estão configurados
- Fallback automático para PagBank se Mercado Pago não estiver disponível
- Interface unificada independente do provedor

## Arquivos Modificados/Criados

### Novos Arquivos
- `src/components/payment/MercadoPagoPayment.tsx` - Componente específico para pagamentos via Mercado Pago

### Arquivos Modificados
- `src/hooks/usePublicPaymentSettings.ts` - Adicionado suporte ao Mercado Pago
- `src/services/newPaymentService.ts` - Métodos para geração de PIX via Mercado Pago
- `src/components/NewPaymentOption.tsx` - Interface atualizada com suporte ao Mercado Pago

## Configuração

### 1. Configurações de Pagamento

Para habilitar o Mercado Pago, adicione uma configuração na tabela `payment_settings` com:

```sql
INSERT INTO payment_settings (
  professional_id,
  provider,
  is_active,
  accepts_pix,
  accepts_credit_card,
  pix_key,
  access_token,
  max_installments
) VALUES (
  'uuid-do-profissional',
  'mercadopago',
  true,
  true,
  true,
  'sua-chave-pix@email.com',
  'seu-access-token-mercado-pago',
  12
);
```

### 2. Variáveis de Ambiente

Adicione as seguintes variáveis no arquivo `.env`:

```env
# Mercado Pago
VITE_MERCADO_PAGO_PUBLIC_KEY=seu_public_key_aqui
MERCADO_PAGO_ACCESS_TOKEN=seu_access_token_aqui
MERCADO_PAGO_WEBHOOK_SECRET=seu_webhook_secret_aqui
```

## Como Funciona

### 1. Detecção de Provedores Disponíveis

O hook `usePublicPaymentSettings` verifica quais provedores estão configurados:

```typescript
const {
  isPixAvailable,           // PIX disponível (PagBank ou Mercado Pago)
  isPagBankAvailable,       // PagBank disponível
  isMercadoPagoAvailable,   // Mercado Pago disponível
  mercadoPagoSettings,      // Configurações do Mercado Pago
  pagBankSettings          // Configurações do PagBank
} = usePublicPaymentSettings(professionalId);
```

### 2. Priorização de Provedores

Quando múltiplos provedores estão disponíveis:

1. **PIX**: Mercado Pago > PagBank
2. **Cartão**: Mercado Pago > PagBank

### 3. Geração de Pagamentos PIX

O serviço `newPaymentService.generatePixPayment()` automaticamente:

1. Verifica se Mercado Pago está disponível
2. Se sim, usa `generateMercadoPagoPixPayment()`
3. Se não, usa `generatePagBankPixPayment()`

### 4. Interface do Usuário

O componente `NewPaymentOption` mostra:

- Botões dinâmicos baseados nos provedores disponíveis
- Texto do botão indica qual provedor será usado
- Mensagem informativa no rodapé

## Componente MercadoPagoPayment

### Props

```typescript
interface MercadoPagoPaymentProps {
  amount: number;              // Valor do pagamento
  description: string;         // Descrição do pagamento
  clientName: string;          // Nome do cliente
  clientEmail?: string;        // Email do cliente
  clientPhone: string;         // Telefone do cliente
  professionalId: string;      // ID do profissional
  bookingId: string;          // ID do agendamento
  installments?: number;       // Número de parcelas (1 = PIX)
  onPaymentSuccess: (paymentId: string) => void;
  onPaymentError: (error: string) => void;
  onBack: () => void;
}
```

### Funcionalidades

- **PIX (installments = 1)**:
  - Gera QR Code visual
  - Código PIX copiável
  - Timer de expiração
  - Verificação de status

- **Cartão (installments > 1)**:
  - Redirecionamento para Mercado Pago
  - Exibição de informações de parcelamento

## API do Mercado Pago

### Endpoints Utilizados

1. **Criar Pagamento PIX**:
   ```
   POST https://api.mercadopago.com/v1/payments
   ```

2. **Verificar Status**:
   ```
   GET https://api.mercadopago.com/v1/payments/{payment_id}
   ```

### Estrutura de Resposta PIX

```json
{
  "id": 123456789,
  "status": "pending",
  "status_detail": "pending_waiting_payment",
  "transaction_amount": 100.00,
  "currency_id": "BRL",
  "payment_method_id": "pix",
  "point_of_interaction": {
    "type": "PIX",
    "transaction_data": {
      "qr_code": "00020126580014br.gov.bcb.pix...",
      "qr_code_base64": "iVBORw0KGgoAAAANSUhEUgAA...",
      "ticket_url": "https://www.mercadopago.com.br/payments/123456789/ticket"
    }
  },
  "date_of_expiration": "2024-01-01T12:30:00.000Z"
}
```

## Webhooks

Para receber notificações de pagamento em tempo real, configure um webhook:

```javascript
// Endpoint para receber webhooks do Mercado Pago
POST /api/webhooks/mercadopago

// Verificar assinatura
const signature = req.headers['x-signature'];
const secret = process.env.MERCADO_PAGO_WEBHOOK_SECRET;

// Processar evento
if (data.action === 'payment.updated') {
  const paymentId = data.data.id;
  // Atualizar status no banco de dados
}
```

## Testes

### Ambiente Sandbox

Use as credenciais de teste do Mercado Pago:

```env
VITE_MERCADO_PAGO_PUBLIC_KEY=TEST-your-public-key
MERCADO_PAGO_ACCESS_TOKEN=TEST-your-access-token
```

### Cartões de Teste

- **Visa**: 4509 9535 6623 3704
- **Mastercard**: 5031 7557 3453 0604
- **CVV**: 123
- **Vencimento**: 11/25

### PIX de Teste

No ambiente sandbox, os PIX são simulados e aprovados automaticamente após alguns segundos.

## Monitoramento

### Logs

Todos os pagamentos são logados com:

```javascript
console.log('🔄 Gerando PIX via Mercado Pago:', paymentData);
console.log('✅ PIX gerado:', response);
console.error('❌ Erro no PIX:', error);
```

### Métricas

Monitore:
- Taxa de conversão por provedor
- Tempo de processamento
- Erros de API
- Abandono de carrinho

## Próximos Passos

1. **Implementar webhooks reais** para notificações em tempo real
2. **Adicionar retry logic** para chamadas de API
3. **Implementar cache** para configurações de pagamento
4. **Adicionar analytics** para comparar performance dos provedores
5. **Implementar split payments** para marketplaces

## Suporte

Para dúvidas sobre a integração:

- Documentação oficial: https://www.mercadopago.com.br/developers
- SDK Node.js: https://www.npmjs.com/package/mercadopago
- Suporte técnico: https://www.mercadopago.com.br/developers/support

## Changelog

### v1.0.0 (2024-01-XX)
- ✅ Integração inicial do Mercado Pago
- ✅ Suporte a PIX com QR Code
- ✅ Suporte a cartão de crédito
- ✅ Sistema de priorização de provedores
- ✅ Interface unificada
- ✅ Componente MercadoPagoPayment
- ✅ Atualização do hook usePublicPaymentSettings
- ✅ Métodos no newPaymentService