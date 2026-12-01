# Correção do Fluxo "Pagar no Local" e PIX

## Problemas Identificados

### Problema 1: "Pagar no Local" não completava
Quando o usuário escolhia "Pagar no Local", o appointment era criado mas:
1. ❌ Não redirecionava para tela de confirmação
2. ❌ Não enviava mensagem WhatsApp de confirmação
3. ❌ Status permanecia como `pending` em vez de `confirmed`

### Problema 2: Payment PIX não vinculado ao Appointment
Quando o usuário escolhia PIX:
1. ❌ Payment era criado com `booking_id: NULL`
2. ❌ Impossível rastrear qual payment pertence a qual appointment
3. ❌ Webhook não conseguia atualizar o appointment correto

## Causas Raiz

### Causa 1: Política RLS Faltando
A tabela `appointments` não tinha política RLS permitindo UPDATE para usuários anônimos (role `anon`). Isso impedia que o código atualizasse o `payment_method`, `payment_status` e `status` após criar o appointment.

### Causa 2: Appointment Criado Tarde Demais
O appointment só era criado DEPOIS que o usuário escolhia o método de pagamento. Quando o payment PIX era criado, o appointment ainda não existia, resultando em `booking_id: NULL`.

### Causa 3: Confirmation Code Não Retornado
A função `createAppointment()` retornava apenas o ID, mas não o código de confirmação, impedindo que a tela de sucesso mostrasse o código.

## Correções Aplicadas

### 1. Política RLS para UPDATE Público ✅
**Arquivo**: `add-public-update-appointments-policy.sql`

```sql
CREATE POLICY "public_update_recent_appointments"
ON appointments
FOR UPDATE
TO anon, authenticated
USING (created_at >= NOW() - INTERVAL '10 minutes')
WITH CHECK (created_at >= NOW() - INTERVAL '10 minutes');
```

**Segurança**: Permite atualizar apenas appointments criados nos últimos 10 minutos, evitando modificações em appointments antigos.

### 2. Criar Appointment ANTES da Tela de Pagamento ✅
**Arquivo**: `src/components/PublicBooking.tsx` - função `handleSubmit()`

**Antes**: Apenas validava e avançava para Step 5
**Depois**: Cria o appointment ANTES de avançar, garantindo que `currentBookingId` existe quando o payment é criado

```typescript
const handleSubmit = async (e: React.FormEvent) => {
  // ... validações ...
  
  // Criar o appointment ANTES de avançar para a tela de pagamento
  if (!currentBookingId) {
    const result = await createAppointment();
    if (!result) return;
  }
  
  setStep(5);
};
```

### 3. Vincular Payment ao Appointment ✅
**Arquivos**: 
- `src/services/payment/PaymentService.ts`
- `supabase/functions/mercadopago-payment/index.ts`

**Antes**: `booking_id: null`
**Depois**: `booking_id: appointmentId || null`

Agora o payment é vinculado ao appointment quando criado.

### 4. Retornar Confirmation Code ✅
**Arquivo**: `src/components/PublicBooking.tsx` - função `createAppointment()`

**Antes**: `return booking.id`
**Depois**: `return { id: booking.id, confirmationCode: code }`

### 5. Refatoração de `handleSkipPayment()` ✅
**Arquivo**: `src/components/PublicBooking.tsx`

**Mudanças**:
- ✅ Captura `confirmationCode` ao criar appointment
- ✅ Aguarda (`await`) o update antes de mostrar tela de sucesso
- ✅ Inclui `confirmationCode` no `confirmationData`
- ✅ Melhor tratamento de erros com try/catch
- ✅ Logs de erro no console para debug

### 6. Refatoração de `handlePaymentConfirmed()` ✅
**Arquivo**: `src/components/PublicBooking.tsx`

**Mudanças**:
- ✅ Captura `confirmationCode` ao criar appointment
- ✅ Inclui `confirmationCode` no `confirmationData`
- ✅ Garante que tela de sucesso mostra código

### 7. Variáveis de Ambiente ✅
**Arquivo**: `.env.local`

Adicionadas variáveis para o frontend:
```env
VITE_N8N_URL="https://n8n.ab7digital.com.br"
VITE_N8N_API_KEY="ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd"
```

## Fluxo Corrigido

### Fluxo "Pagar no Local"
1. Usuário preenche formulário e clica "Próximo: Pagamento"
   - ✅ Appointment é criado com `status: 'pending'`
   - ✅ `currentBookingId` e `confirmationCode` são capturados
2. Usuário clica em "Pagar no Local"
3. `handleSkipPayment()` é chamado:
   - ✅ Atualiza appointment para `payment_method: 'cash'`, `status: 'confirmed'`
   - ✅ Envia webhook para N8N (confirmação WhatsApp)
   - ✅ Atualiza UI com `setConfirmationData()` incluindo código
   - ✅ Chama `setBookingSuccess(true)` → mostra tela de confirmação
4. ✅ Usuário vê tela de confirmação com código
5. ✅ Usuário recebe mensagem WhatsApp

### Fluxo PIX
1. Usuário preenche formulário e clica "Próximo: Pagamento"
   - ✅ Appointment é criado com `status: 'pending'`
   - ✅ `currentBookingId` e `confirmationCode` são capturados
2. Usuário clica em "PIX"
3. Payment é criado:
   - ✅ `booking_id` vinculado ao appointment
   - ✅ QR Code gerado e exibido
4. Usuário escaneia QR Code e paga
5. Webhook do MercadoPago confirma pagamento
6. `handlePaymentConfirmed()` é chamado:
   - ✅ Atualiza appointment para `status: 'confirmed'`
   - ✅ Envia webhook para N8N (confirmação WhatsApp)
   - ✅ Mostra tela de confirmação com código
7. ✅ Usuário vê tela de confirmação
8. ✅ Usuário recebe mensagem WhatsApp

### Opção Extra no Fluxo PIX
Se o usuário não conseguir pagar via PIX:
- ✅ Botão "Pagar no Local" disponível na tela de aguardo
- ✅ Limpa polling de verificação
- ✅ Chama `handleSkipPayment()` para confirmar com pagamento local

## Testes Realizados

✅ Política RLS aplicada com sucesso
✅ Update via API pública funcionando
✅ Webhook N8N respondendo corretamente (200 OK)
✅ Appointments sendo atualizados para `status: 'confirmed'`
✅ Payment vinculado ao appointment via `booking_id`

## Build e Deploy

- Build #77 executado com sucesso
- PM2 restart #77 aplicado
- Edge Function `mercadopago-payment` deployada
- Sistema pronto para teste

## Próximos Passos

Testar ambos os fluxos no navegador:

### Teste 1: Pagar no Local
1. Acessar página de agendamento público
2. Preencher dados e escolher horário
3. Clicar em "Pagar no Local"
4. ✅ Verificar se mostra tela de confirmação com código
5. ✅ Verificar se recebe mensagem WhatsApp

### Teste 2: PIX
1. Acessar página de agendamento público
2. Preencher dados e escolher horário
3. Clicar em "PIX"
4. ✅ Verificar se QR Code é exibido
5. ✅ Verificar se payment tem `booking_id` vinculado
6. Pagar via PIX
7. ✅ Verificar se mostra tela de confirmação com código
8. ✅ Verificar se recebe mensagem WhatsApp

### Teste 3: PIX → Pagar no Local
1. Acessar página de agendamento público
2. Preencher dados e escolher horário
3. Clicar em "PIX"
4. Na tela de aguardo, clicar em "Pagar no Local"
5. ✅ Verificar se mostra tela de confirmação com código
6. ✅ Verificar se recebe mensagem WhatsApp

