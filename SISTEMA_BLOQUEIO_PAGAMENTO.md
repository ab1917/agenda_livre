# Sistema de Bloqueio por Atraso de Pagamento

## 📋 Visão Geral

Este sistema implementa o bloqueio automático de serviços após 5 dias de atraso no pagamento da assinatura via Stripe. Os profissionais que não regularizarem seus pagamentos terão acesso restrito a:

- ❌ **Criação de novos agendamentos**
- ❌ **Processamento de pagamentos**
- ❌ **Envio de mensagens WhatsApp**

## 🚀 Implementação

### 1. Aplicar o Sistema no Banco de Dados

```bash
# Executar o script de aplicação
node apply_service_blocking_system.js
```

Ou aplicar manualmente no Supabase:
1. Acesse o painel do Supabase
2. Vá para **SQL Editor**
3. Cole o conteúdo do arquivo `create_service_blocking_system.sql`
4. Execute o script

### 2. Testar o Sistema

```bash
# Executar testes automatizados
node test_service_blocking.js
```

## 🔧 Funcionalidades Implementadas

### Funções SQL Criadas

| Função | Descrição | Retorno |
|--------|-----------|----------|
| `is_subscription_blocked_by_overdue(user_uuid)` | Verifica se usuário está bloqueado | `BOOLEAN` |
| `get_subscription_block_details(user_uuid)` | Detalhes completos do bloqueio | `TABLE` |
| `can_create_appointment(user_uuid)` | Permissão para agendamentos | `BOOLEAN` |
| `can_process_payment(user_uuid)` | Permissão para pagamentos | `BOOLEAN` |
| `can_send_whatsapp_message(user_uuid)` | Permissão para WhatsApp | `BOOLEAN` |
| `check_service_access(user_uuid, service_type)` | Verificação detalhada de acesso | `JSON` |
| `log_blocked_attempt(user_uuid, service_type, user_agent, ip_address)` | Registra tentativas bloqueadas | `VOID` |

### Middleware JavaScript

O sistema inclui middleware para verificação automática:

```typescript
import { 
  canCreateAppointment, 
  canProcessPayment, 
  canSendWhatsAppMessage,
  checkServiceAccess 
} from '@/middleware/serviceBlockingMiddleware';

// Verificar antes de criar agendamento
const allowed = await canCreateAppointment(userId);
if (!allowed) {
  // Usuário será notificado automaticamente
  return;
}
```

## 📊 Lógica de Bloqueio

### Critérios de Bloqueio

1. **Status da Assinatura**: `past_due` ou `unpaid`
2. **Período de Carência**: 5 dias após vencimento
3. **Cálculo**: `current_period_end + 5 dias < hoje`

### Estados de Assinatura

| Status | Comportamento |
|--------|---------------|
| `active` | ✅ Acesso liberado |
| `trialing` | ✅ Acesso liberado (período de teste) |
| `canceled` | ✅ Acesso liberado (até o fim do período pago) |
| `past_due` | ⏳ Carência de 5 dias, depois bloqueio |
| `unpaid` | ⏳ Carência de 5 dias, depois bloqueio |
| `null` | ✅ Usuário free (sem assinatura) |

## 🔍 Monitoramento e Logs

### Tabela de Logs

Todas as tentativas de acesso bloqueadas são registradas na tabela `service_block_logs`:

```sql
SELECT 
  user_id,
  service_type,
  blocked_reason,
  days_overdue,
  attempted_at,
  user_agent,
  ip_address
FROM service_block_logs
WHERE attempted_at >= NOW() - INTERVAL '7 days'
ORDER BY attempted_at DESC;
```

### Auditoria

- **Tentativas bloqueadas** são registradas automaticamente
- **Informações coletadas**: User Agent, IP, timestamp, motivo
- **Retenção**: Logs mantidos indefinidamente para auditoria

## 🎯 Uso nos Componentes

### Hook React para Monitoramento

```tsx
import { useServiceAccess } from '@/middleware/serviceBlockingMiddleware';

function AppointmentForm() {
  const { user } = useAuth();
  const { isBlocked, accessStatus } = useServiceAccess(user?.id, 'appointment');
  
  if (isBlocked) {
    return <ServiceBlockAlert 
      userId={user?.id} 
      serviceType="appointment" 
    />;
  }
  
  return <AppointmentFormContent />;
}
```

### Verificação Manual

```typescript
// Verificar acesso antes de ação crítica
const access = await checkServiceAccess(userId, 'payment');

if (access.blocked) {
  console.log(`Bloqueado: ${access.reason}`);
  console.log(`Dias em atraso: ${access.days_overdue}`);
  return;
}

// Prosseguir com ação
processPayment();
```

## ⚙️ Configuração do Stripe

### Webhooks Necessários

Configure os seguintes webhooks no Stripe para atualização automática:

```
invoice.payment_failed
invoice.payment_succeeded
customer.subscription.updated
customer.subscription.deleted
```

### Atualização de Status

O sistema monitora automaticamente mudanças na tabela `subscriptions` via triggers:

```sql
-- Trigger automático para limpeza de logs quando assinatura fica ativa
CREATE TRIGGER trigger_update_subscription_block_status
    AFTER UPDATE OF status ON subscriptions
    FOR EACH ROW
    EXECUTE FUNCTION update_subscription_block_status();
```

## 🚨 Tratamento de Erros

### Política de Segurança

Em caso de erro nas verificações:
- **Padrão**: Permitir acesso (fail-safe)
- **Log**: Registrar erro para investigação
- **Notificação**: Informar usuário sobre problema temporário

### Fallback

```typescript
try {
  const allowed = await canCreateAppointment(userId);
  return allowed;
} catch (error) {
  console.error('Erro na verificação:', error);
  // Permitir acesso em caso de erro do sistema
  return true;
}
```

## 📈 Métricas e Relatórios

### Consultas Úteis

```sql
-- Usuários bloqueados atualmente
SELECT 
  s.user_id,
  s.status,
  s.current_period_end,
  EXTRACT(DAY FROM (NOW() - s.current_period_end)) as days_overdue
FROM subscriptions s
WHERE s.status IN ('past_due', 'unpaid')
  AND s.current_period_end < NOW() - INTERVAL '5 days';

-- Tentativas de acesso bloqueadas por dia
SELECT 
  DATE(attempted_at) as date,
  service_type,
  COUNT(*) as blocked_attempts
FROM service_block_logs
WHERE attempted_at >= NOW() - INTERVAL '30 days'
GROUP BY DATE(attempted_at), service_type
ORDER BY date DESC;

-- Usuários com mais tentativas bloqueadas
SELECT 
  user_id,
  COUNT(*) as attempts,
  MAX(attempted_at) as last_attempt
FROM service_block_logs
WHERE attempted_at >= NOW() - INTERVAL '7 days'
GROUP BY user_id
ORDER BY attempts DESC
LIMIT 10;
```

## 🔧 Manutenção

### Limpeza de Logs

```sql
-- Limpar logs antigos (opcional, executar mensalmente)
DELETE FROM service_block_logs 
WHERE attempted_at < NOW() - INTERVAL '90 days';
```

### Verificação de Integridade

```bash
# Executar verificação completa
node test_service_blocking.js
```

## 🆘 Suporte e Troubleshooting

### Problemas Comuns

1. **Funções não encontradas**
   - Executar `apply_service_blocking_system.js`
   - Verificar permissões no Supabase

2. **Usuário bloqueado incorretamente**
   - Verificar status da assinatura no Stripe
   - Executar `get_subscription_block_details(user_id)`

3. **Logs não sendo criados**
   - Verificar se tabela `service_block_logs` existe
   - Testar função `log_blocked_attempt`

### Contato

Para suporte técnico, consulte a documentação do projeto ou entre em contato com a equipe de desenvolvimento.

---

**✅ Sistema implementado com sucesso!**

O sistema de bloqueio por atraso de pagamento está agora ativo e monitorando automaticamente as assinaturas via Stripe.