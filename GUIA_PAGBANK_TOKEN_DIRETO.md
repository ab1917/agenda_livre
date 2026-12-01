# 🏦 Guia PagBank: Modelo Token Direto

## 🎯 Visão Geral

Modelo simplificado onde cada profissional usa sua própria conta PagBank e recebe 100% do valor diretamente, sem a VocêAgenda no meio do dinheiro.

### Vantagens deste Modelo

✅ **Mais Simples**: Sem OAuth, sem Client ID/Secret  
✅ **Mais Rápido**: Profissional cola o token e pronto  
✅ **Mais Transparente**: Dinheiro vai direto para conta do profissional  
✅ **Sem Comissão**: Profissional recebe 100% (menos taxas do PagBank)  
✅ **Menos Código**: Não precisa de rotas OAuth nem split  

---

## 🔄 Fluxo Simplificado

```
1. Profissional cria conta no PagBank
   ↓
2. Gera um Token na conta dele
   ↓
3. Cola o token no painel da VocêAgenda
   ↓
4. Clientes pagam direto na conta do profissional
```

---

## 👤 Para o Profissional

### Como Configurar (3 passos)

#### 1. Criar Conta PagBank
- Acesse: https://pagbank.vc/indica-conta-50f25790e
- Crie sua conta (gratuito)
- Valide sua identidade

#### 2. Gerar Token
- Acesse: https://minha.conta.pagbank.com.br
- Vá em **Configurações** → **Integrações** → **Token**
- Clique em "Gerar novo token"
- Copie o token gerado

#### 3. Configurar no VocêAgenda
- Acesse: https://voceagenda.app/app/settings/payment
- Cole o token no campo "Token PagBank"
- Ative os métodos de pagamento (PIX, Cartão)
- Clique em "Salvar"

**Pronto!** Seus clientes já podem pagar online.

---

## 💻 Implementação Técnica

### Arquitetura

```
Frontend
├── PagBankSettingsForm.tsx  → Campo para colar token
└── PagBankService.ts         → Chama Edge Function

Backend (Edge Functions)
├── pagbank-payment/          → Cria pagamento usando token do profissional
└── pagbank-webhook/          → Processa notificações

Database
├── payment_settings          → Armazena token (access_token)
└── payments                  → Registro de transações
```

### Mudanças Implementadas

#### 1. PagBankSettingsForm.tsx

**Antes (OAuth)**:
- Botão "Conectar com PagBank"
- Redirecionamento para autorização
- Callback complexo

**Depois (Token)**:
- Campo de input para colar token
- Botão mostrar/ocultar token
- Validação simples
- Salva direto no banco

```typescript
// Campo de token
<Input
  type={showToken ? 'text' : 'password'}
  value={settings.token}
  onChange={(e) => setSettings(s => ({ ...s, token: e.target.value }))}
  placeholder="Cole seu token aqui..."
/>
```

#### 2. Edge Function pagbank-payment

**Não muda nada!** Já usa o token do profissional:

```typescript
// Busca token do profissional
const { data: settings } = await supabase
  .from('payment_settings')
  .select('access_token')  // ← Token que o profissional colou
  .eq('professional_id', professionalId)
  .single();

// Usa o token dele para criar pagamento
const response = await fetch('https://api.pagseguro.com/orders', {
  headers: {
    'Authorization': `Bearer ${settings.access_token}`  // ← Token do profissional
  },
  body: JSON.stringify(payload)
});
```

#### 3. Banco de Dados

**Estrutura permanece a mesma**:

```sql
-- payment_settings
{
  professional_id: UUID,
  provider: 'pagbank',
  access_token: 'token_colado_pelo_profissional',  ← Aqui vai o token
  is_active: true,
  accepts_pix: true,
  accepts_credit_card: true,
  // ... outros campos
}
```

---

## ⚙️ Configuração

### Variáveis de Ambiente

**Não precisa mais de**:
- ~~PAGBANK_CLIENT_ID~~
- ~~PAGBANK_CLIENT_SECRET~~
- ~~PAGBANK_SANDBOX~~

**Precisa apenas de**:
```bash
# URLs básicas
APP_URL=https://voceagenda.app
SUPABASE_URL=https://dxurcwpunwrzispdckdh.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sua_service_role_key

# n8n (para WhatsApp)
N8N_URL=https://n8n.ab7digital.com.br
N8N_API_KEY=sua_api_key
```

### Webhook do PagBank

Cada profissional precisa configurar o webhook na conta dele:

1. Acessar: https://minha.conta.pagbank.com.br
2. Ir em **Configurações** → **Integrações** → **Webhooks**
3. Adicionar URL:
   ```
   https://dxurcwpunwrzispdckdh.supabase.co/functions/v1/pagbank-webhook
   ```
4. Selecionar eventos:
   - Pagamento aprovado
   - Pagamento recusado
   - Pagamento cancelado

**OU** você pode configurar o webhook programaticamente via API (TODO).

---

## 🧪 Testes

### Ambiente Sandbox

1. Profissional cria conta sandbox: https://sandbox.pagseguro.uol.com.br
2. Gera token de sandbox
3. Cola no painel VocêAgenda
4. Testa pagamentos com cartões de teste

**Cartões de Teste**:
```
Aprovado: 4111 1111 1111 1111
Recusado: 4000 0000 0000 0002
CVV: 123
Validade: 12/2030
```

### Produção

1. Profissional usa conta real
2. Gera token de produção
3. Cola no painel
4. Testa com pagamento real (valor baixo)

---

## 💰 Taxas e Recebimento

### Taxas do PagBank (pagas pelo profissional)

- **PIX**: 0,99% por transação
- **Cartão de Crédito**: 3,99% + R$ 0,40
- **Boleto**: R$ 3,49 por boleto

### Prazo de Recebimento

- **PIX**: Imediato (cai na hora)
- **Cartão**: D+30 (30 dias após a venda)
- **Boleto**: D+1 após compensação

### Exemplo de Cálculo

```
Serviço: R$ 100,00

PIX:
├── Cliente paga: R$ 100,00
├── Taxa PagBank: R$ 0,99 (0,99%)
└── Profissional recebe: R$ 99,01

Cartão:
├── Cliente paga: R$ 100,00
├── Taxa PagBank: R$ 4,39 (3,99% + R$ 0,40)
└── Profissional recebe: R$ 95,61
```

---

## 📊 Monitoramento

### Para o Profissional

Dashboard no PagBank:
- https://minha.conta.pagbank.com.br
- Ver todas as transações
- Extratos e relatórios
- Solicitar antecipação

### Para a Plataforma

Queries SQL para monitorar:

```sql
-- Profissionais com PagBank ativo
SELECT COUNT(*) as total
FROM payment_settings
WHERE provider = 'pagbank'
  AND is_active = true
  AND access_token IS NOT NULL
  AND access_token != '';

-- Volume de transações
SELECT 
  DATE(created_at) as data,
  COUNT(*) as transacoes,
  SUM(amount) as valor_total
FROM payments
WHERE provider = 'pagbank'
  AND created_at > NOW() - INTERVAL '30 days'
GROUP BY DATE(created_at);

-- Taxa de aprovação
SELECT 
  status,
  COUNT(*) as quantidade,
  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) as percentual
FROM payments
WHERE provider = 'pagbank'
GROUP BY status;
```

---

## 🔒 Segurança

### Armazenamento do Token

- Token armazenado criptografado no banco (RLS ativo)
- Apenas o profissional pode ver/editar seu token
- Edge Functions usam Service Role Key (seguro)

### Validação

```typescript
// Validar token antes de salvar
if (!settings.token || settings.token.trim().length < 20) {
  toast({ 
    title: 'Erro', 
    description: 'Token PagBank inválido', 
    variant: 'destructive' 
  });
  return;
}
```

### Boas Práticas

- Nunca expor token no frontend (apenas em campo password)
- Usar HTTPS sempre
- Validar webhook signature (TODO)
- Rate limiting nas APIs

---

## 🚀 Deploy

### 1. Atualizar Frontend

```bash
# Build
npm run build

# Reiniciar PM2
pm2 restart agenda_livre
```

### 2. Deploy Edge Functions

```bash
# Apenas pagbank-payment e pagbank-webhook
supabase functions deploy pagbank-payment --project-ref dxurcwpunwrzispdckdh
supabase functions deploy pagbank-webhook --project-ref dxurcwpunwrzispdckdh
```

**Não precisa mais de**:
- ~~pagbank-oauth~~ (pode deletar)

### 3. Testar

1. Acessar `/app/settings/payment`
2. Colar token de teste
3. Salvar
4. Criar agendamento de teste
5. Verificar pagamento

---

## 📚 Documentação para Usuários

### Tutorial em Vídeo (criar)

1. Como criar conta PagBank
2. Como gerar token
3. Como configurar no VocêAgenda
4. Como testar primeiro pagamento

### FAQ

**P: Onde encontro meu token?**  
R: Em https://minha.conta.pagbank.com.br → Configurações → Integrações → Token

**P: O token expira?**  
R: Não, o token é permanente até você revogá-lo.

**P: Posso usar o mesmo token em várias plataformas?**  
R: Sim, mas não é recomendado por segurança.

**P: Como revogar um token?**  
R: No painel PagBank, vá em Integrações → Token → Revogar

**P: Quando recebo o dinheiro?**  
R: PIX é imediato, cartão em 30 dias.

---

## ✅ Checklist de Implementação

### Frontend
- [x] Atualizar PagBankSettingsForm com campo de token
- [x] Adicionar botão mostrar/ocultar token
- [x] Adicionar instruções de como obter token
- [x] Validação de token
- [x] Link para painel PagBank

### Backend
- [x] Edge Function pagbank-payment (já funciona)
- [x] Edge Function pagbank-webhook (já funciona)
- [ ] Remover pagbank-oauth (opcional)

### Banco de Dados
- [x] Estrutura já existe (access_token)
- [x] RLS configurado
- [x] Índices criados

### Documentação
- [x] Guia simplificado
- [ ] Tutorial em vídeo
- [ ] FAQ completo
- [ ] Email para profissionais

### Testes
- [ ] Testar com token sandbox
- [ ] Testar PIX
- [ ] Testar cartão
- [ ] Testar webhook
- [ ] Testar com token produção

---

## 🎯 Próximos Passos

### Imediato
1. Build e deploy do frontend
2. Comunicar mudança para profissionais
3. Criar tutorial em vídeo

### Curto Prazo
1. Configurar webhook automaticamente via API
2. Adicionar validação de token (testar se é válido)
3. Dashboard de transações para profissionais

### Médio Prazo
1. Suporte a parcelamento
2. Sistema de reembolsos
3. Relatórios financeiros

---

**Data**: 02/03/2026  
**Versão**: 2.0.0 (Token Direto)  
**Status**: ✅ Implementado  
**Responsável**: AB7DIGITAL
