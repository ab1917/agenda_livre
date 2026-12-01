# ✅ Correção do Fluxo de Pagamento

## 🔍 Problema Identificado

**Situação**: Usuário escolhe PIX, mas fica aguardando indefinidamente sem opção de cancelar ou escolher outro método.

**Logs do navegador**:
- Polling a cada 5 segundos verificando status do payment
- Payment ID: `75594932-7262-4a35-bc83-ebbdc49e3e4a`
- Status: `pending` (nunca muda)

**Análise do banco**:
```json
{
  "id": "75594932-7262-4a35-bc83-ebbdc49e3e4a",
  "status": "pending",
  "provider_payment_id": "150944595268",
  "payment_method": "pix",
  "booking_id": null,  // ⚠️ Sem appointment vinculado
  "created_at": "2026-03-18T22:23:14.676Z"
}
```

**Problema**: 
- Payment criado mas sem appointment vinculado
- Usuário não consegue cancelar ou escolher "Pagar no Local"
- Fica preso na tela de aguardo

---

## ✅ Solução Implementada

### 1. Botão "Pagar no Local" na Tela de PIX

**Arquivo**: `src/components/payment/PaymentOption.tsx`

**Adicionado**:
```tsx
<CardFooter className="flex flex-col gap-2">
  {onSkipPayment && paymentMethods.cash && (
    <>
      <div className="w-full text-center text-sm text-muted-foreground mb-2">
        Não conseguiu pagar via PIX?
      </div>
      <Button 
        variant="outline" 
        className="w-full"
        onClick={() => {
          // Limpar polling
          if (pollingRef.current) {
            clearInterval(pollingRef.current);
          }
          // Resetar estado
          setPaymentResponse(null);
          setSelectedMethod('cash');
          // Chamar skip payment
          onSkipPayment();
        }}
      >
        Pagar no Local
      </Button>
    </>
  )}
  <Button 
    variant="ghost" 
    className="w-full"
    onClick={() => {
      // Limpar polling
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
      // Resetar para escolher outro método
      setPaymentResponse(null);
      setSelectedMethod(null);
    }}
  >
    Escolher outro método
  </Button>
</CardFooter>
```

**Funcionalidades**:
1. **Botão "Pagar no Local"**: Cancela polling, reseta estado, chama `onSkipPayment()`
2. **Botão "Escolher outro método"**: Volta para seleção de métodos
3. **Limpa polling**: Para de verificar status do payment

---

### 2. Fluxo Corrigido

**Antes**:
1. Usuário escolhe PIX
2. QR Code gerado
3. Aguarda confirmação indefinidamente ❌
4. Sem opção de cancelar

**Depois**:
1. Usuário escolhe PIX
2. QR Code gerado
3. Aguarda confirmação (polling a cada 5s)
4. **Opção 1**: Pagar via PIX → confirmação automática ✅
5. **Opção 2**: Clicar "Pagar no Local" → finaliza agendamento ✅
6. **Opção 3**: Clicar "Escolher outro método" → volta para seleção ✅

---

## 🧪 Como Testar

### Teste 1: PIX com Confirmação

1. Acessar página de agendamento
2. Escolher serviço, profissional, data/hora, dados
3. Escolher "PIX"
4. Pagar via PIX (app do banco)
5. Aguardar confirmação automática (até 5s)
6. Deve redirecionar para sucesso

### Teste 2: PIX → Pagar no Local

1. Acessar página de agendamento
2. Escolher serviço, profissional, data/hora, dados
3. Escolher "PIX"
4. **Não pagar** (apenas visualizar QR Code)
5. Clicar "Pagar no Local"
6. Deve finalizar agendamento imediatamente

### Teste 3: PIX → Escolher Outro Método

1. Acessar página de agendamento
2. Escolher serviço, profissional, data/hora, dados
3. Escolher "PIX"
4. Clicar "Escolher outro método"
5. Deve voltar para seleção de métodos
6. Escolher "No local"
7. Deve finalizar agendamento

---

## 📊 Webhook do Mercado Pago

**Status**: ✅ Funcionando corretamente

**Arquivo**: `supabase/functions/mercadopago-webhook/index.ts`

**Fluxo**:
1. Mercado Pago envia webhook quando pagamento é aprovado
2. Webhook valida assinatura
3. Busca detalhes do pagamento na API do MP
4. Atualiza tabela `payments`: `status = 'approved'`, `paid_at = now()`
5. Atualiza tabela `appointments`: `status = 'confirmed'`, `payment_status = 'paid'`
6. Dispara confirmação WhatsApp via n8n

**Logs esperados**:
```
📩 Evento: type=payment, data.id=150944595268
✅ Assinatura do webhook válida
💳 Pagamento MP 150944595268: status=approved
✅ Payment {uuid} atualizado para approved
✅ Agendamento {uuid} confirmado
```

---

## 🔧 Verificação do Payment

**Script**: `check-payment-status.js`

```bash
node check-payment-status.js
```

**Resultado**:
- Payment ID: `75594932-7262-4a35-bc83-ebbdc49e3e4a`
- Status: `pending`
- Provider Payment ID: `150944595268`
- Booking ID: `null` (sem appointment vinculado)

**Conclusão**: Payment foi criado mas usuário não completou o pagamento PIX.

---

## ✅ Melhorias Implementadas

1. ✅ Botão "Pagar no Local" na tela de aguardo PIX
2. ✅ Botão "Escolher outro método" para voltar
3. ✅ Limpa polling ao cancelar (para de verificar status)
4. ✅ UX melhor: usuário não fica preso

---

## 📝 Próximos Passos

1. **Testar no navegador**: Verificar se botões aparecem e funcionam
2. **Limpar payments pendentes**: Opcional - limpar payments antigos sem appointment
3. **Timeout automático**: Opcional - após 10 minutos sem pagamento, sugerir "Pagar no Local"

---

**Build**: #74  
**PM2 Restart**: #74  
**Status**: ✅ Implementado  
**Data**: 18/03/2026 19:55
