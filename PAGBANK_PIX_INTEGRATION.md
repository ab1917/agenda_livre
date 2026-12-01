# Integração PagBank com PIX - Documentação

## Visão Geral

Este documento descreve a implementação da integração entre PagBank e PIX no sistema Agenda Livre, permitindo que os usuários escolham entre pagamento via PIX ou cartão de crédito dentro de uma única interface unificada do PagBank.

## Arquivos Modificados/Criados

### 1. Novo Componente: `PagBankPixPayment.tsx`

**Localização:** `src/components/payment/PagBankPixPayment.tsx`

**Funcionalidades:**
- Interface unificada para PIX e cartão de crédito via PagBank
- Seleção de método de pagamento (PIX ou Cartão)
- Geração de QR Code PIX em tempo real
- Timer de expiração para PIX
- Opções de parcelamento para cartão
- Verificação automática de status de pagamento
- Redirecionamento seguro para PagBank (cartão)

**Características principais:**
- **PIX via PagBank:** Gera códigos PIX através da API do PagBank
- **Cartão via PagBank:** Redireciona para ambiente seguro do PagBank
- **Interface responsiva:** Adaptada para mobile e desktop
- **Feedback visual:** Indicadores de carregamento e status
- **Segurança:** Certificação SSL e criptografia

### 2. Serviço Atualizado: `newPaymentService.ts`

**Localização:** `src/services/newPaymentService.ts`

**Novos métodos adicionados:**

#### `generatePagBankPixPayment()`
- Gera pagamentos PIX através da API do PagBank
- Retorna QR Code e dados de expiração
- Salva registro no banco de dados

#### `generateTraditionalPixPayment()`
- Mantém compatibilidade com PIX tradicional
- Usado quando PagBank não está configurado

#### `callPagBankPixAPI()`
- Simula chamadas para API do PagBank PIX
- Estrutura preparada para integração real
- Endpoint: `POST https://ws.sandbox.pagseguro.uol.com.br/pix/pay`

#### `callPagBankCreditCardAPI()`
- Simula chamadas para API do PagBank cartão
- Gera links de pagamento seguros
- Endpoint: `POST https://ws.sandbox.pagseguro.uol.com.br/orders`

### 3. Componente Atualizado: `NewPaymentOption.tsx`

**Localização:** `src/components/NewPaymentOption.tsx`

**Mudanças implementadas:**
- Integração do novo componente `PagBankPixPayment`
- Lógica condicional para usar PagBank quando disponível
- Fallback para PIX tradicional quando necessário
- Suporte a ambos os métodos (PIX e cartão) via PagBank

## Fluxo de Pagamento

### PIX via PagBank

1. **Seleção:** Usuário escolhe PIX como método de pagamento
2. **Verificação:** Sistema verifica se PagBank está configurado
3. **Geração:** Chama API do PagBank para gerar PIX
4. **Exibição:** Mostra QR Code e código PIX
5. **Monitoramento:** Verifica status a cada 5 segundos
6. **Confirmação:** Atualiza status quando pagamento é confirmado

### Cartão via PagBank

1. **Seleção:** Usuário escolhe cartão como método
2. **Parcelamento:** Seleciona número de parcelas (1-12x)
3. **Geração:** Cria link de pagamento PagBank
4. **Redirecionamento:** Abre ambiente seguro do PagBank
5. **Retorno:** Monitora fechamento da janela
6. **Verificação:** Confirma status do pagamento

## Configurações Necessárias

### Banco de Dados

Certifique-se de que a tabela `payment_settings` possui as colunas:

```sql
-- Colunas obrigatórias para PagBank + PIX
accepts_pix BOOLEAN DEFAULT false;
access_token TEXT; -- Token de acesso do PagBank
webhook_url TEXT; -- URL para webhooks
webhook_secret TEXT; -- Segredo para validação
```

### Variáveis de Ambiente

```env
# PagBank Configuration
PAGBANK_CLIENT_ID=your_client_id
PAGBANK_CLIENT_SECRET=your_client_secret
PAGBANK_SANDBOX=true # Para ambiente de teste
```

## Integração com API Real

### PIX - PagBank

Para integração real, substitua o método `callPagBankPixAPI()` por:

```typescript
private async callPagBankPixAPI(data: any, accessToken: string): Promise<any> {
  const response = await fetch('https://ws.sandbox.pagseguro.uol.com.br/pix/pay', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`
    },
    body: JSON.stringify({
      reference_id: data.reference_id,
      amount: {
        value: Math.round(data.amount * 100),
        currency: 'BRL'
      },
      expiration_date: data.expiration_date,
      customer: data.customer,
      additional_info: [
        {
          name: 'Descrição',
          value: data.description
        }
      ]
    })
  });
  
  return await response.json();
}
```

### Cartão - PagBank

Para integração real, substitua o método `callPagBankCreditCardAPI()` por:

```typescript
private async callPagBankCreditCardAPI(data: any, accessToken: string): Promise<any> {
  const response = await fetch('https://ws.sandbox.pagseguro.uol.com.br/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`
    },
    body: JSON.stringify({
      reference_id: data.reference_id,
      customer: data.customer,
      items: [
        {
          reference_id: 'item-1',
          name: data.description,
          quantity: 1,
          unit_amount: Math.round(data.amount * 100)
        }
      ],
      charges: [
        {
          reference_id: 'charge-1',
          description: data.description,
          amount: {
            value: Math.round(data.amount * 100),
            currency: 'BRL'
          },
          payment_method: {
            type: 'CREDIT_CARD',
            installments: data.installments
          }
        }
      ],
      notification_urls: [
        process.env.PAGBANK_WEBHOOK_URL
      ]
    })
  });
  
  return await response.json();
}
```

## Webhooks

### Configuração

Para receber notificações de pagamento, configure um endpoint webhook:

```typescript
// src/api/webhooks/pagbank.ts
export async function POST(request: Request) {
  const signature = request.headers.get('x-pagseguro-signature');
  const body = await request.text();
  
  // Validar assinatura
  if (!validateSignature(body, signature)) {
    return new Response('Invalid signature', { status: 401 });
  }
  
  const data = JSON.parse(body);
  
  // Atualizar status do pagamento
  await newPaymentService.updatePaymentStatus(
    data.reference_id,
    data.charges[0].status,
    data.id
  );
  
  return new Response('OK', { status: 200 });
}
```

## Testes

### Dados de Teste - PagBank Sandbox

**Cartões de teste:**
- **Aprovado:** 4111111111111111
- **Negado:** 4000000000000002
- **CVV:** 123
- **Validade:** 12/2030

**PIX de teste:**
- Todos os PIX gerados no sandbox são automaticamente aprovados após 30 segundos

## Monitoramento

### Logs importantes

- `Erro ao gerar PIX via PagBank` - Problema na API PIX
- `Erro ao gerar pagamento PagBank` - Problema na API cartão
- `Configurações do PagBank não encontradas` - Configuração ausente

### Métricas recomendadas

- Taxa de conversão PIX vs Cartão
- Tempo médio de pagamento
- Taxa de abandono no checkout
- Erros de API por método

## Próximos Passos

1. **Implementar webhooks reais** para notificações automáticas
2. **Adicionar retry logic** para chamadas de API
3. **Implementar cache** para tokens de acesso
4. **Adicionar logs estruturados** para monitoramento
5. **Criar dashboard** de métricas de pagamento
6. **Implementar testes automatizados** para fluxos de pagamento

## Suporte

Para dúvidas sobre a integração:
- Documentação PagBank: https://dev.pagseguro.uol.com.br/
- Suporte técnico: suporte@pagseguro.uol.com.br