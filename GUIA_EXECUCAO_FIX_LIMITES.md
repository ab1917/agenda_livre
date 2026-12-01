# Guia de Execução - Correção de Limites

## 📋 Pré-requisitos

- Acesso ao Supabase Dashboard
- Permissões de administrador no banco de dados
- Backup recente do banco (recomendado)

---

## 🚀 PASSO 1: Executar Script SQL

### 1.1 Acessar SQL Editor
1. Abra o Supabase Dashboard
2. Vá em **SQL Editor**
3. Clique em **New Query**

### 1.2 Copiar e Executar Script
1. Abra o arquivo `FIX_PLAN_LIMITS_INFRASTRUCTURE.sql`
2. Copie TODO o conteúdo
3. Cole no SQL Editor
4. Clique em **Run** (ou pressione Ctrl+Enter)

### 1.3 Verificar Logs
O script mostrará mensagens de verificação no final:
```
✓ Coluna services_used existe
✓ Coluna payments_limit existe
✓ Coluna payments_used existe
✓ Função can_create_appointment existe
✓ Função can_create_service existe
✓ Função can_process_payment existe
✓ Trigger trigger_increment_appointments_used existe
...
```

⚠️ **Se algum item mostrar ✗**, execute o script novamente.

---

## 🧪 PASSO 2: Testar Funções SQL

### 2.1 Obter ID de um Usuário de Teste
```sql
-- Buscar um usuário para teste
SELECT 
    p.user_id,
    p.name,
    p.email,
    pl.appointments_used,
    pl.appointments_limit
FROM professionals p
LEFT JOIN plan_limits pl ON p.user_id = pl.user_id
WHERE pl.current_period_end > NOW()
LIMIT 1;
```

Copie o `user_id` retornado.

### 2.2 Testar Função can_create_appointment
```sql
-- Substituir 'USER_ID_AQUI' pelo ID copiado acima
SELECT can_create_appointment('USER_ID_AQUI');
```

**Resultado Esperado**: 
- `true` se o usuário ainda tem agendamentos disponíveis
- `false` se atingiu o limite

### 2.3 Testar Função get_plan_limits_status
```sql
-- Ver status completo dos limites
SELECT get_plan_limits_status('USER_ID_AQUI');
```

**Resultado Esperado**: JSON com todos os limites
```json
{
  "appointments": {
    "used": 5,
    "limit": 10,
    "remaining": 5,
    "percentage": 50,
    "can_create": true
  },
  "services": {
    "used": 2,
    "limit": 3,
    "remaining": 1,
    "percentage": 67,
    "can_create": true
  },
  ...
}
```

### 2.4 Testar Trigger de Incremento
```sql
-- 1. Ver contador atual
SELECT appointments_used, appointments_limit
FROM plan_limits
WHERE user_id = 'USER_ID_AQUI'
AND NOW() BETWEEN current_period_start AND current_period_end;

-- 2. Criar um agendamento de teste (ajustar IDs conforme necessário)
INSERT INTO appointments (
    professional_id,
    client_name,
    client_email,
    service_id,
    appointment_date,
    start_time,
    end_time,
    status
) VALUES (
    'USER_ID_AQUI',
    'Cliente Teste',
    'teste@example.com',
    (SELECT id FROM services WHERE professional_id = 'USER_ID_AQUI' LIMIT 1),
    NOW() + INTERVAL '1 day',
    '10:00',
    '11:00',
    'scheduled'
);

-- 3. Verificar se o contador foi incrementado
SELECT appointments_used, appointments_limit
FROM plan_limits
WHERE user_id = 'USER_ID_AQUI'
AND NOW() BETWEEN current_period_start AND current_period_end;

-- 4. Limpar teste (opcional)
DELETE FROM appointments 
WHERE client_name = 'Cliente Teste' 
AND professional_id = 'USER_ID_AQUI';
```

**Resultado Esperado**: `appointments_used` deve ter aumentado em 1.

---

## 🔍 PASSO 3: Verificar Dados Existentes

### 3.1 Verificar Limites de Todos os Usuários
```sql
SELECT 
    p.name,
    p.email,
    pl.appointments_used,
    pl.appointments_limit,
    pl.services_used,
    pl.services_limit,
    pl.payments_used,
    pl.payments_limit,
    pl.current_period_end,
    CASE 
        WHEN pl.current_period_end < NOW() THEN 'EXPIRADO'
        WHEN pl.appointments_used >= pl.appointments_limit AND pl.appointments_limit > 0 THEN 'LIMITE ATINGIDO'
        ELSE 'ATIVO'
    END as status
FROM professionals p
LEFT JOIN plan_limits pl ON p.user_id = pl.user_id
ORDER BY pl.current_period_end DESC;
```

### 3.2 Identificar Usuários Sem plan_limits
```sql
SELECT 
    p.user_id,
    p.name,
    p.email,
    p.plan
FROM professionals p
LEFT JOIN plan_limits pl ON p.user_id = pl.user_id
WHERE pl.user_id IS NULL;
```

⚠️ **Se houver usuários sem plan_limits**, execute:
```sql
-- Criar plan_limits para usuários sem registro
-- (Ajustar conforme necessário)
```

---

## ✅ PASSO 4: Validação Final

### Checklist de Validação

- [ ] Script SQL executado sem erros
- [ ] Todas as verificações mostraram ✓
- [ ] Função `can_create_appointment` retorna boolean
- [ ] Função `get_plan_limits_status` retorna JSON válido
- [ ] Trigger incrementa contador ao criar agendamento
- [ ] Trigger decrementa contador ao cancelar agendamento
- [ ] Todos os usuários ativos têm `plan_limits`
- [ ] Limites de pagamentos foram configurados

---

## 🐛 Troubleshooting

### Erro: "function is_subscription_blocked_by_overdue does not exist"
**Solução**: A função de verificação de atraso não existe. Execute:
```sql
-- Criar função temporária que sempre retorna false
CREATE OR REPLACE FUNCTION is_subscription_blocked_by_overdue(p_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN FALSE; -- Temporariamente desabilitar verificação de atraso
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### Erro: "column professional_id does not exist in table appointments"
**Solução**: Ajustar nome da coluna no trigger. Verificar estrutura:
```sql
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'appointments';
```

### Erro: "column professional_id does not exist in table services"
**Solução**: Similar ao anterior, ajustar nome da coluna.

### Contador não incrementa
**Verificar**:
1. Trigger foi criado? `SELECT * FROM pg_trigger WHERE tgname LIKE '%appointments%';`
2. Função existe? `SELECT * FROM pg_proc WHERE proname LIKE '%increment%';`
3. Período está ativo? `SELECT * FROM plan_limits WHERE user_id = 'X' AND NOW() BETWEEN current_period_start AND current_period_end;`

---

## 📊 Queries Úteis para Monitoramento

### Ver usuários próximos do limite
```sql
SELECT 
    p.name,
    pl.appointments_used,
    pl.appointments_limit,
    ROUND((pl.appointments_used::NUMERIC / pl.appointments_limit::NUMERIC) * 100) as percentage
FROM professionals p
JOIN plan_limits pl ON p.user_id = pl.user_id
WHERE pl.appointments_limit > 0
AND pl.appointments_used >= (pl.appointments_limit * 0.8)
AND NOW() BETWEEN pl.current_period_start AND pl.current_period_end
ORDER BY percentage DESC;
```

### Ver usuários que atingiram limite
```sql
SELECT 
    p.name,
    p.email,
    pl.appointments_used,
    pl.appointments_limit,
    pl.current_period_end
FROM professionals p
JOIN plan_limits pl ON p.user_id = pl.user_id
WHERE pl.appointments_used >= pl.appointments_limit
AND pl.appointments_limit > 0
AND NOW() BETWEEN pl.current_period_start AND pl.current_period_end;
```

### Estatísticas gerais
```sql
SELECT 
    COUNT(*) as total_usuarios,
    COUNT(CASE WHEN pl.appointments_used >= pl.appointments_limit AND pl.appointments_limit > 0 THEN 1 END) as usuarios_limite_atingido,
    AVG(CASE WHEN pl.appointments_limit > 0 THEN (pl.appointments_used::NUMERIC / pl.appointments_limit::NUMERIC) * 100 ELSE 0 END) as media_uso_percentual
FROM professionals p
LEFT JOIN plan_limits pl ON p.user_id = pl.user_id
WHERE NOW() BETWEEN pl.current_period_start AND pl.current_period_end;
```

---

## 🎯 Próximos Passos

Após validar que o SQL está funcionando:

1. ✅ **Atualizar Frontend** - Aplicar verificações nos componentes
2. ✅ **Criar Modal de Upgrade** - Mostrar quando limite for atingido
3. ✅ **Adicionar Analytics** - Monitorar quantos usuários atingem limites
4. ✅ **Testar em Produção** - Com usuários reais

---

**Data**: 21/02/2026  
**Versão**: 1.0  
**Status**: Pronto para execução
