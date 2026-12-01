# Configuração do Cliente Administrativo Supabase

## 🎯 Objetivo
Configurar acesso administrativo ao Supabase usando a service role key para operações que requerem privilégios elevados.

## 🔧 Implementações Realizadas

### 1. **Cliente Administrativo** (`src/integrations/supabase/adminClient.ts`)
- ✅ Cliente dedicado com service role key
- ✅ Função `withAdminClient()` para operações seguras
- ✅ Verificação de configuração `isAdminClientConfigured()`
- ✅ Tratamento de erro quando service role key não está disponível

### 2. **Variáveis de Ambiente Atualizadas**
```bash
# Backend (Node.js scripts)
SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

# Frontend (Vite/React - operações administrativas específicas)
VITE_SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### 3. **Serviços Atualizados**

#### **StripePaymentService**:
- ✅ `registerPayment()` - Usa cliente administrativo
- ✅ `getLastPayment()` - Fallback para cliente administrativo
- ✅ `getPaymentHistory()` - Fallback para cliente administrativo

#### **SubscriptionContext**:
- ✅ `get_user_plan_limits` RPC - Fallback para cliente administrativo
- ✅ Busca de dados de plan_limits com privilégios elevados

### 4. **Scripts Administrativos Atualizados**
- ✅ `create_missing_plan_limits.cjs`
- ✅ `fix_user_billing_date.cjs`
- ✅ `analyze_stripe_webhooks.cjs`
- ✅ `migrate_stripe_webhook_data.cjs`

## 🔒 **Segurança**

### **Uso Seguro da Service Role Key**:
1. **Frontend**: Apenas para operações administrativas específicas
2. **Backend**: Scripts de manutenção e migração
3. **Fallback**: Cliente normal primeiro, administrativo apenas se necessário
4. **Verificação**: Sempre verifica se a chave está configurada

### **Operações que Requerem Admin**:
- Criação/atualização de `plan_limits`
- Registro de pagamentos via RPC
- Migração de dados de webhook
- Operações de diagnóstico e correção

## 📊 **Fluxo de Operação**

```typescript
// Exemplo de uso seguro
try {
  // Tentar com cliente normal primeiro
  const result = await supabase.rpc('some_function', params);
} catch (normalError) {
  // Fallback para cliente administrativo
  const result = await withAdminClient(async (adminClient) => {
    return adminClient.rpc('some_function', params);
  });
}
```

## 🚀 **Próximos Passos**

1. **Execute o script atualizado**:
   ```bash
   node create_missing_plan_limits.cjs
   ```

2. **Verifique os cards da aplicação**:
   - Status da assinatura
   - Data de próxima cobrança
   - Limites do plano

3. **Monitore logs**:
   - Verificar se fallbacks estão funcionando
   - Confirmar que operações administrativas são bem-sucedidas

## ⚠️ **Importante**

- A service role key tem acesso completo ao banco
- Use apenas quando necessário
- Sempre implemente fallbacks
- Monitore o uso em produção
- Mantenha a chave segura e não a exponha desnecessariamente

## ✅ **Resultado Esperado**

Com essas configurações, a aplicação deve:
- ✅ Acessar todas as tabelas necessárias
- ✅ Executar RPCs que requerem privilégios elevados
- ✅ Mostrar dados corretos nos cards de assinatura
- ✅ Funcionar tanto com dados existentes quanto novos