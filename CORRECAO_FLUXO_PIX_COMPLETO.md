# Correção Completa do Fluxo PIX

## ✅ CORREÇÕES IMPLEMENTADAS

### 1. Função `createAppointment` - Aceita parâmetros opcionais
```typescript
const createAppointment = async (overrides?: {
  status?: string;
  payment_method?: string;
  payment_status?: string;
}) => {
  // Agora pode criar appointment com status='confirmed', payment_method='pix', etc.
}
```

### 2. Função `handlePaymentGenerated` - NÃO cria appointment para PIX
```typescript
const handlePaymentGenerated = async (paymentData: any) => {
  const { paymentLink, paymentMethod, paymentId } = paymentData;
  
  // Para PIX, NÃO criar appointment ainda
  if (paymentMethod === 'pix') {
    console.log('✅ PIX gerado, aguardando confirmação de pagamento...');
    setCurrentBookingId(null); // Garantir que não há booking ainda
    return;
  }
  
  // Para outros métodos (cartão), criar appointment normalmente
  // ...
}
```

### 3. Função `handlePaymentConfirmed` - Cria appointment e vincula payment
```typescript
const handlePaymentConfirmed = async (paymentId?: string) => {
  let bookingId = currentBookingId;
  
  if (!bookingId) {
    // Criar appointment com status=confirmed, payment_method=pix
    const result = await createAppointment({
      status: 'confirmed',
      payment_method: 'pix',
      payment_status: 'paid'
    });
    if (!result) return;
    bookingId = result.id;
    
    // VINCULAR payment ao appointment
    if (paymentId) {
      await supabasePublic
        .from('payments')
        .update({ booking_id: bookingId })
        .eq('id', paymentId);
    }
  }
  
  // Enviar WhatsApp
  // ...
}
```

### 4. PaymentOption.tsx - Passa paymentId para onPaymentConfirmed
```typescript
if (data?.status === 'approved' || data?.status === 'paid') {
  clearInterval(pollingRef.current!);
  setPixConfirmed(true);
  if (onPaymentConfirmed) {
    console.log('✅ PIX confirmado, chamando onPaymentConfirmed com paymentId:', paymentResponse.paymentId);
    onPaymentConfirmed(paymentResponse.paymentId!);
  }
}
```

---

## 🔍 TESTE REALIZADO

### Payment ID: `fad96652-127d-4664-a6aa-45a34094c704`
### Provider Payment ID: `151171624582`

1. ✅ Payment criado com `booking_id: null` (esperado)
2. ✅ Payment criado com `status: 'pending'`
3. ✅ Webhook simulado atualizou status para `approved`
4. ❌ Polling não detectou porque página foi fechada antes do webhook

---

## 🎯 FLUXO CORRETO AGORA

```
1. Usuário clica "Próximo: Pagamento"
2. Usuário seleciona "PIX"
3. handleProcessPayment() chama Edge Function mercadopago-payment
4. Edge Function cria payment com booking_id=null
5. Edge Function retorna QR Code PIX
6. handlePaymentGenerated() é chamado
7. handlePaymentGenerated() detecta paymentMethod='pix' e NÃO cria appointment
8. QR Code é exibido
9. Polling inicia (a cada 5 segundos verifica status do payment)
10. Usuário paga o PIX
11. Mercado Pago envia webhook para Edge Function mercadopago-webhook
12. Webhook atualiza payment.status = 'approved'
13. Polling detecta payment.status = 'approved'
14. onPaymentConfirmed(paymentId) é chamado
15. handlePaymentConfirmed() cria appointment com:
    - status: 'confirmed'
    - payment_method: 'pix'
    - payment_status: 'paid'
16. handlePaymentConfirmed() vincula payment ao appointment via booking_id
17. handlePaymentConfirmed() envia webhook WhatsApp
18. Página de confirmação é exibida
```

---

## ⚠️ PROBLEMA IDENTIFICADO

O webhook do Mercado Pago está demorando para ser processado. No teste:
- PIX gerado: 12:52:24
- Webhook simulado: 13:38:28 (46 minutos depois!)

Isso significa que o webhook real do Mercado Pago pode estar:
1. Não sendo enviado
2. Sendo bloqueado
3. Demorando muito para chegar

---

## 🔧 PRÓXIMOS PASSOS

### Teste Completo:
1. Fazer novo agendamento
2. Selecionar PIX
3. Pagar o PIX
4. **MANTER A PÁGINA ABERTA** (não fechar)
5. Aguardar o polling detectar (até 5 minutos)
6. Verificar se:
   - Appointment é criado
   - Payment é vinculado
   - WhatsApp é enviado
   - Página de confirmação é exibida

### Se não funcionar:
1. Verificar logs da Edge Function mercadopago-webhook
2. Verificar se Mercado Pago está enviando webhook
3. Verificar URL do webhook no painel do Mercado Pago

---

## 📋 CHECKLIST

- [x] createAppointment aceita parâmetros opcionais
- [x] handlePaymentGenerated NÃO cria appointment para PIX
- [x] handlePaymentConfirmed cria appointment com status correto
- [x] handlePaymentConfirmed vincula payment ao appointment
- [x] PaymentOption passa paymentId para onPaymentConfirmed
- [x] Build executado (#85)
- [ ] Teste completo com PIX real
- [ ] Verificar webhook Mercado Pago

---

## 🚀 BUILD

Build #85 executado com sucesso.
PM2 restart pendente.
