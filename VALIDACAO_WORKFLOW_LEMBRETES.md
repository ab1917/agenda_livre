# Validação: Workflow de Lembretes por Plano

**Data**: 21/02/2026  
**Status**: ✅ WORKFLOW IMPORTADO - Aguardando Validação

---

## ✅ Status Atual

- ✅ Workflow modificado criado
- ✅ Backup do workflow original realizado
- ✅ Validação de JSON e estrutura completa
- ✅ Workflow importado no n8n
- ⏳ Aguardando testes com dados reais

---

## 🔍 Próximos Passos de Validação

### 1. Verificar Visualmente no n8n

Acesse o workflow no n8n e confirme:

- [ ] Novo nó "Verificar Plano para Lembretes" está visível
- [ ] Nó está posicionado entre "Buscar Profissional" e "Buscar Serviço"
- [ ] Conexões estão corretas (setas conectando os nós)
- [ ] Workflow está ativo (toggle "Active" ligado)

### 2. Executar Teste Manual

No n8n, clique em **"Execute Workflow"** e observe:

**O que procurar nos logs:**

✅ **Sucesso - Plano START/PRO/SUPER_PLUS:**
```
✅ [PLAN_OK] Profissional xxx - Plano start permite lembretes
```

✅ **Sucesso - Plano FREE (Bloqueado):**
```
⚠️ [PLAN_RESTRICTION] Profissional xxx (Nome)
   Plano: free
   Agendamento: yyy
   Cliente: Nome Cliente
   ❌ Lembretes disponíveis apenas para planos START ou superior
```

❌ **Erro - Se aparecer:**
```
❌ [ERROR] Profissional não encontrado
```
→ Verificar se nó "Buscar Profissional" está retornando dados

### 3. Criar Dados de Teste (Opcional)

Se quiser testar com dados controlados:

```sql
-- Verificar planos dos profissionais existentes
SELECT id, name, plan, email 
FROM professionals 
ORDER BY plan;

-- Atualizar plano de um profissional para teste
UPDATE professionals 
SET plan = 'free' 
WHERE id = 'UUID_DO_PROFISSIONAL';

-- Criar agendamento de teste
INSERT INTO appointments (
  professional_id,
  client_name,
  client_phone,
  client_email,
  appointment_date,
  appointment_time,
  status
) VALUES (
  'UUID_DO_PROFISSIONAL',
  'Cliente Teste',
  '79999999999',
  'teste@email.com',
  CURRENT_DATE + INTERVAL '1 day',
  '10:00:00',
  'confirmed'
);
```

### 4. Monitorar Execuções Automáticas

O workflow executa automaticamente a cada 30 minutos. Monitore:

**Como verificar:**
1. Acesse o n8n
2. Vá em "Executions" no menu lateral
3. Observe as execuções do workflow "Lembrete de Agendamento"
4. Clique em cada execução para ver os logs

**O que observar:**
- Execuções com sucesso (verde)
- Execuções com erro (vermelho) - investigar causa
- Logs mostrando bloqueios de plano FREE
- Logs mostrando envios para planos START+

### 5. Verificar Logs no Banco de Dados

```sql
-- Ver lembretes enviados nas últimas 24h
SELECT 
  created_at,
  event_type,
  professional_id,
  status,
  event_data->>'plan' as plan,
  event_data->>'client_name' as client_name
FROM automation_logs
WHERE event_type IN ('reminder_sent', 'reminder_blocked_by_plan')
  AND created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- Contar lembretes por plano
SELECT 
  event_data->>'plan' as plan,
  COUNT(*) as total
FROM automation_logs
WHERE event_type = 'reminder_sent'
  AND created_at > NOW() - INTERVAL '7 days'
GROUP BY event_data->>'plan';

-- Ver lembretes bloqueados
SELECT 
  created_at,
  event_data->>'professional_name' as professional,
  event_data->>'plan' as plan,
  event_data->>'client_name' as client
FROM automation_logs
WHERE event_type = 'reminder_blocked_by_plan'
  AND created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;
```

---

## 🎯 Critérios de Sucesso

### Mínimo para Aprovar (Checklist)

- [ ] Workflow importado sem erros
- [ ] Novo nó visível e conectado corretamente
- [ ] Execução manual funciona sem erros
- [ ] Logs mostram mensagens de bloqueio para FREE
- [ ] Logs mostram mensagens de permissão para START+
- [ ] Workflow de confirmações continua funcionando
- [ ] Nenhum erro crítico nas execuções automáticas

### Ideal (Validação Completa)

- [ ] Testado com profissionais de todos os planos (FREE, START, PRO, SUPER_PLUS)
- [ ] Lembretes bloqueados para FREE confirmados
- [ ] Lembretes enviados para START+ confirmados
- [ ] Logs registrados corretamente no banco
- [ ] Monitoramento de 24h sem erros
- [ ] Usuários reais não reportaram problemas

---

## 🐛 Troubleshooting

### Problema: Workflow não executa

**Possíveis causas:**
- Workflow não está ativo
- Credenciais do Supabase expiradas
- Erro de conexão com banco

**Solução:**
1. Verificar toggle "Active" está ligado
2. Testar credenciais do Supabase
3. Verificar logs de erro no n8n

### Problema: Todos os lembretes são bloqueados

**Possíveis causas:**
- Campo `plan` está null/vazio para todos
- Planos estão em uppercase (FREE vs free)

**Solução:**
```sql
-- Verificar planos dos profissionais
SELECT id, name, plan FROM professionals;

-- Atualizar planos se necessário
UPDATE professionals 
SET plan = LOWER(COALESCE(plan, 'free'));
```

### Problema: Nenhum lembrete é bloqueado

**Possíveis causas:**
- Nó de verificação não está sendo executado
- Lógica de verificação com erro

**Solução:**
1. Verificar conexões entre nós no n8n
2. Executar workflow manualmente e observar logs
3. Verificar se nó "Verificar Plano para Lembretes" aparece nos logs

### Problema: Erro "PROFESSIONAL_NOT_FOUND"

**Possíveis causas:**
- Nó "Buscar Profissional" não retorna dados
- professional_id inválido

**Solução:**
1. Verificar query do nó "Buscar Profissional"
2. Confirmar que professional_id existe no banco
3. Verificar credenciais do Supabase

---

## 📊 Métricas para Monitorar

### Primeiras 24 horas

- Total de execuções do workflow
- Total de lembretes processados
- Total de lembretes bloqueados (FREE)
- Total de lembretes enviados (START+)
- Taxa de erro (deve ser < 5%)

### Primeira semana

- Distribuição de lembretes por plano
- Feedback de usuários
- Erros reportados
- Performance do workflow

---

## 🔄 Rollback (Se Necessário)

Se algo der errado e precisar voltar ao workflow anterior:

### Opção 1: Via Interface n8n
1. Acesse o n8n
2. Abra o workflow "Lembrete de Agendamento"
3. Menu "..." → "Import from File"
4. Selecione: `/www/wwwroot/agenda_livre/n8n/Lembrete de Agendamento.json.backup`
5. Confirme a substituição

### Opção 2: Via Arquivo Local
```bash
# Restaurar backup
cp "n8n/Lembrete de Agendamento.json.backup" "n8n/Lembrete de Agendamento.json"

# Reimportar no n8n via interface
```

---

## 📝 Registro de Validação

### Data: _____________

**Testado por:** _____________

**Resultados:**

- [ ] Workflow importado com sucesso
- [ ] Execução manual funcionou
- [ ] Logs corretos observados
- [ ] Plano FREE bloqueado
- [ ] Planos START+ permitidos
- [ ] Sem erros críticos

**Observações:**
_____________________________________________
_____________________________________________
_____________________________________________

**Status Final:** 
- [ ] ✅ APROVADO - Manter em produção
- [ ] ⚠️ APROVADO COM RESSALVAS - Monitorar
- [ ] ❌ REPROVADO - Fazer rollback

**Assinatura:** _____________

---

## 📞 Suporte

Se encontrar problemas:

1. **Verificar logs do n8n** (Executions → Ver detalhes)
2. **Consultar este documento** (seção Troubleshooting)
3. **Verificar banco de dados** (queries acima)
4. **Fazer rollback se crítico** (instruções acima)

---

**Documento criado**: 21/02/2026  
**Última atualização**: 21/02/2026  
**Status**: ✅ PRONTO PARA VALIDAÇÃO
