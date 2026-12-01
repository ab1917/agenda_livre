# 🚨 EXECUTE ESTA FUNÇÃO NO SUPABASE DASHBOARD

## 📋 **INSTRUÇÕES:**

1. **Acesse:** [Supabase Dashboard](https://supabase.com/dashboard)
2. **Vá para:** SQL Editor
3. **Cole e execute** o código abaixo:

```sql
-- Função para obter limites do plano do usuário
CREATE OR REPLACE FUNCTION get_user_plan_limits(user_id UUID)
RETURNS JSON AS $$
DECLARE
    plan_limits_record RECORD;
BEGIN
    -- Buscar limites do plano do usuário
    SELECT * INTO plan_limits_record
    FROM plan_limits 
    WHERE plan_limits.user_id = get_user_plan_limits.user_id
    ORDER BY created_at DESC
    LIMIT 1;
    
    -- Se não encontrou, retornar limites padrão
    IF plan_limits_record IS NULL THEN
        RETURN json_build_object(
            'appointments_limit', 50,
            'appointments_used', 0,
            'clients_limit', 100,
            'services_limit', 10,
            'whatsapp_messages_limit', 100,
            'whatsapp_messages_used', 0
        );
    END IF;
    
    RETURN json_build_object(
        'appointments_limit', plan_limits_record.appointments_limit,
        'appointments_used', plan_limits_record.appointments_used,
        'clients_limit', plan_limits_record.clients_limit,
        'services_limit', plan_limits_record.services_limit,
        'whatsapp_messages_limit', plan_limits_record.whatsapp_messages_limit,
        'whatsapp_messages_used', plan_limits_record.whatsapp_messages_used,
        'current_period_start', plan_limits_record.current_period_start,
        'current_period_end', plan_limits_record.current_period_end
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Conceder permissões
GRANT EXECUTE ON FUNCTION get_user_plan_limits(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_plan_limits(UUID) TO anon;
```

## ✅ **APÓS EXECUTAR:**

Execute este comando para testar:

```bash
node check_function_exists.cjs
```

## 🔧 **PRÓXIMOS PASSOS:**

1. ✅ Executar a função no Supabase
2. 🧹 Limpar cache da aplicação
3. 🔄 Rebuild da aplicação

---

**⚠️ IMPORTANTE:** Execute no Supabase Dashboard primeiro, depois volte aqui!