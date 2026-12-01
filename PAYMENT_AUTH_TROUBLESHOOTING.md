# 🔧 Guia de Troubleshooting - Erro de Autenticação ao Salvar Configurações de Pagamento

## 🚨 Problema Identificado

**Erro:** `Usuário não autenticado` / `Nenhuma sessão ativa encontrada` ao tentar salvar configurações do Mercado Pago.

## 🔍 Diagnóstico Realizado

✅ **Infraestrutura OK:**
- Variáveis de ambiente do Supabase configuradas
- Tabela `payment_settings` existe
- Políticas RLS configuradas corretamente
- Cliente Supabase configurado adequadamente

❌ **Problema:** Sessão de autenticação não está sendo mantida ou reconhecida no frontend.

## 🛠️ Soluções por Prioridade

### 1. **SOLUÇÃO IMEDIATA - Logout/Login**

```bash
# No navegador, abra o DevTools (F12) e execute:
localStorage.clear();
sessionStorage.clear();
# Depois faça logout e login novamente
```

### 2. **VERIFICAÇÃO DE SESSÃO NO NAVEGADOR**

Abra o DevTools (F12) → Application → Local Storage → `https://voceagenda.app`

Procure por chaves que começam com:
- `supabase.auth.token`
- `sb-[project-ref]-auth-token`

Se não existirem ou estiverem vazias, a sessão foi perdida.

### 3. **VERIFICAÇÃO DE CONFIGURAÇÃO DO CLIENTE SUPABASE**

Verifique se o arquivo `src/lib/clientManager.ts` está usando as configurações corretas:

```typescript
// Deve ter persistSession: true para manter a sessão
const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});
```

### 4. **VERIFICAÇÃO DE DOMÍNIO/SUBDOMÍNIO**

O problema pode estar relacionado a conflitos de domínio. Verifique:

1. **URL de Redirect no Supabase Dashboard:**
   - Vá para Authentication → URL Configuration
   - Adicione: `https://voceagenda.app/**`

2. **Site URL:**
   - Deve ser: `https://voceagenda.app`

### 5. **VERIFICAÇÃO DE POLÍTICAS RLS**

Execute no Supabase Dashboard → SQL Editor:

```sql
-- Verificar se o usuário atual está autenticado
SELECT auth.uid() as current_user_id;

-- Verificar se o usuário tem um profissional associado
SELECT p.id, p.name, p.user_id 
FROM professionals p 
WHERE p.user_id = auth.uid();

-- Testar acesso às configurações de pagamento
SELECT * FROM payment_settings 
WHERE professional_id IN (
  SELECT id FROM professionals WHERE user_id = auth.uid()
);
```

### 6. **CORREÇÃO DE POLÍTICAS RLS (Se necessário)**

Se as políticas estiverem com problema, execute no Supabase Dashboard:

```sql
-- Remover políticas existentes
DROP POLICY IF EXISTS "authenticated_read_own_payment_settings" ON payment_settings;
DROP POLICY IF EXISTS "authenticated_insert_own_payment_settings" ON payment_settings;
DROP POLICY IF EXISTS "authenticated_update_own_payment_settings" ON payment_settings;
DROP POLICY IF EXISTS "authenticated_delete_own_payment_settings" ON payment_settings;

-- Recriar políticas corrigidas
CREATE POLICY "authenticated_read_own_payment_settings" ON payment_settings
  FOR SELECT
  TO authenticated
  USING (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "authenticated_insert_own_payment_settings" ON payment_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "authenticated_update_own_payment_settings" ON payment_settings
  FOR UPDATE
  TO authenticated
  USING (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "authenticated_delete_own_payment_settings" ON payment_settings
  FOR DELETE
  TO authenticated
  USING (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  );
```

## 🔧 Debug Avançado

### Verificar Hook usePaymentSettings

Adicione logs temporários no arquivo `src/hooks/usePaymentSettings.ts`:

```typescript
const savePaymentSettings = async (settings: PaymentSettings) => {
  console.log('🔍 Iniciando savePaymentSettings');
  
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  console.log('📋 Sessão:', session);
  console.log('❌ Erro de sessão:', sessionError);
  
  if (sessionError || !session) {
    console.log('🚨 Problema de sessão detectado');
    throw new Error('Nenhuma sessão ativa. Faça login novamente.');
  }
  
  // ... resto do código
};
```

### Verificar Estado de Autenticação

Adicione um componente de debug temporário:

```typescript
// AuthDebug.tsx
import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';

export function AuthDebug() {
  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      console.log('🔍 Estado da sessão:', session);
      console.log('👤 Usuário:', session?.user);
    };
    
    checkAuth();
    
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('🔄 Mudança de auth:', event, session);
    });
    
    return () => subscription.unsubscribe();
  }, []);
  
  return null;
}
```

## 🎯 Próximos Passos

1. **Teste a Solução 1** (logout/login) primeiro
2. Se não resolver, **verifique a Solução 2** (localStorage)
3. Se ainda persistir, **execute as verificações SQL** (Solução 5)
4. Como último recurso, **aplique a correção de políticas RLS** (Solução 6)

## 📞 Links Úteis

- [Supabase Dashboard](https://supabase.com/dashboard/projects)
- [Documentação de Auth do Supabase](https://supabase.com/docs/guides/auth)
- [Troubleshooting RLS](https://supabase.com/docs/guides/auth/row-level-security)

---

**💡 Dica:** O erro mais comum é a sessão ter expirado ou sido limpa. Na maioria dos casos, um simples logout/login resolve o problema.