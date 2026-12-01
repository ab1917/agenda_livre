# 🚀 Guia de Execução no Supabase

## Passo a Passo para Criar as Funções SQL

### 📋 Pré-requisitos
- Acesso ao Supabase Dashboard
- Tabela `stripe_payments` já existe (✅ confirmado)
- Tabela `plan_limits` com dados (✅ 20 registros)

### 🔧 Execução

#### **PASSO 1: Acessar o SQL Editor**
1. Vá para: https://supabase.com/dashboard/project/[seu-projeto]/sql
2. Clique em "New Query"

#### **PASSO 2: Executar Função de Cálculo de Data**
1. **Copie e cole** o conteúdo do arquivo `execute_step_by_step.sql`
2. **Clique em "Run"**
3. **Verifique o resultado**: Deve mostrar uma data como `2025-02-28 10:00:00+00`

**✅ Se funcionou**: A data deve ser 28 de fevereiro (31 jan → 28 fev)
**❌ Se deu erro**: Copie o erro e me envie

#### **PASSO 3: Executar Função de Registro de Pagamento**
1. **Copie e cole** o conteúdo do arquivo `execute_step_2.sql`
2. **Clique em "Run"**
3. **Verifique**: Deve aparecer "Query executed successfully"

#### **PASSO 4: Executar Funções de Consulta**
1. **Copie e cole** o conteúdo do arquivo `execute_step_3.sql`
2. **Clique em "Run"**
3. **Verifique**: Deve aparecer "Query executed successfully"

### 🧪 Teste Final
Após executar todos os passos, execute este teste no SQL Editor:

```sql
-- Testar se todas as funções foram criadas
SELECT calculate_next_billing_date('2025-01-31T10:00:00Z', 'monthly') as test_result;
```

**Resultado esperado**: `2025-02-28 10:00:00+00`

### 🎯 Próximo Passo
Após criar as funções com sucesso, execute no terminal:

```bash
node test_billing_cycle_edge_cases.cjs
```

Este teste deve passar todos os casos edge (31 jan → 28 fev, etc.)

### ⚠️ Possíveis Erros

#### Erro: "relation stripe_payments does not exist"
**Solução**: Execute primeiro o `CREATE_STRIPE_PAYMENTS_TABLE.sql`

#### Erro: "function already exists"
**Solução**: Normal, as funções estão sendo atualizadas (CREATE OR REPLACE)

#### Erro: "permission denied"
**Solução**: Verifique se está logado como owner do projeto

### 📞 Se Precisar de Ajuda
Se algum passo der erro:
1. Copie a mensagem de erro completa
2. Me informe qual passo estava executando
3. Vou ajudar a resolver

### 🎉 Sucesso!
Quando todos os passos funcionarem:
- ✅ Funções SQL criadas
- ✅ Lógica de cobrança funcionando
- ✅ Pronto para migrar dados da `plan_limits`
- ✅ Pronto para configurar webhook do Stripe