# 🛠️ Comandos Úteis - Multi-Profissional

## Verificação e Validação

### Verificar Status das Migrações
```bash
node migrations/execute-migrations.js
```

### Verificar Políticas RLS
```bash
node migrations/check-rls-policies.js
```

### Verificar Profissionais no Banco
```sql
-- Ver todos profissionais
SELECT id, name, role, owner_user_id, is_active 
FROM professionals 
ORDER BY role DESC, name;

-- Contar por role
SELECT role, COUNT(*) as count 
FROM professionals 
WHERE is_active = true 
GROUP BY role;

-- Ver hierarquia de equipe
SELECT 
  p1.name as admin,
  p2.name as staff,
  p2.specialization
FROM professionals p1
LEFT JOIN professionals p2 ON p2.owner_user_id = p1.user_id
WHERE p1.role = 'admin'
ORDER BY p1.name, p2.name;
```

### Verificar Serviços e Vínculos
```sql
-- Ver serviços com profissionais vinculados
SELECT 
  s.name as service,
  p.name as professional,
  p.role
FROM services s
JOIN service_professionals sp ON sp.service_id = s.id
JOIN professionals p ON p.id = sp.professional_id
WHERE s.is_active = true AND p.is_active = true
ORDER BY s.name, p.name;

-- Contar profissionais por serviço
SELECT 
  s.name,
  COUNT(sp.professional_id) as professional_count
FROM services s
LEFT JOIN service_professionals sp ON sp.service_id = s.id
WHERE s.is_active = true
GROUP BY s.id, s.name
ORDER BY professional_count DESC;

-- Serviços sem profissionais vinculados
SELECT s.id, s.name
FROM services s
LEFT JOIN service_professionals sp ON sp.service_id = s.id
WHERE s.is_active = true AND sp.id IS NULL;
```

## Desenvolvimento

### Iniciar Servidor de Desenvolvimento
```bash
npm run dev
```

### Verificar Erros TypeScript
```bash
npx tsc --noEmit
```

### Rodar Testes (quando implementados)
```bash
npm test
```

## Queries Úteis

### Criar Profissional Staff Manualmente
```sql
INSERT INTO professionals (
  name,
  display_name,
  role,
  owner_user_id,
  user_id,
  slug,
  is_active,
  plan,
  monthly_bookings_count,
  rating,
  review_count,
  is_profile_complete
) VALUES (
  'Nome do Profissional',
  'Nome de Exibição',
  'staff',
  'uuid-do-admin',
  NULL,
  '',
  true,
  'free',
  0,
  0,
  0,
  false
);
```

### Vincular Profissional a Serviço
```sql
INSERT INTO service_professionals (service_id, professional_id)
VALUES ('uuid-do-servico', 'uuid-do-profissional');
```

### Desativar Profissional
```sql
UPDATE professionals 
SET is_active = false 
WHERE id = 'uuid-do-profissional' AND role = 'staff';
```

### Reativar Profissional
```sql
UPDATE professionals 
SET is_active = true 
WHERE id = 'uuid-do-profissional';
```

### Ver Agendamentos por Profissional
```sql
SELECT 
  p.name as professional,
  COUNT(a.id) as total_appointments,
  COUNT(CASE WHEN a.appointment_date >= CURRENT_DATE THEN 1 END) as future_appointments
FROM professionals p
LEFT JOIN appointments a ON a.professional_id = p.id
WHERE p.is_active = true
GROUP BY p.id, p.name
ORDER BY total_appointments DESC;
```

### Verificar Limites de Plano
```sql
SELECT 
  p.name,
  p.plan,
  COUNT(staff.id) as staff_count,
  CASE 
    WHEN p.plan IN ('free', 'start') THEN 1
    WHEN p.plan IN ('pro', 'pro_plus') THEN 10
    WHEN p.plan = 'super_plus' THEN 100
  END as plan_limit
FROM professionals p
LEFT JOIN professionals staff ON staff.owner_user_id = p.user_id AND staff.is_active = true
WHERE p.role = 'admin'
GROUP BY p.id, p.name, p.plan;
```

## Troubleshooting

### Problema: Profissional não aparece na lista
```sql
-- Verificar se está ativo
SELECT id, name, is_active FROM professionals WHERE id = 'uuid';

-- Reativar se necessário
UPDATE professionals SET is_active = true WHERE id = 'uuid';
```

### Problema: Não consegue adicionar profissional
```sql
-- Verificar limite do plano
SELECT 
  p.plan,
  COUNT(staff.id) as current_count
FROM professionals p
LEFT JOIN professionals staff ON staff.owner_user_id = p.user_id
WHERE p.user_id = 'uuid-do-admin'
GROUP BY p.plan;
```

### Problema: Erro ao vincular profissional a serviço
```sql
-- Verificar se ambos existem e pertencem à mesma conta
SELECT 
  s.id as service_id,
  s.name as service_name,
  s.owner_user_id as service_owner,
  p.id as professional_id,
  p.name as professional_name,
  p.owner_user_id as professional_owner
FROM services s, professionals p
WHERE s.id = 'uuid-servico' AND p.id = 'uuid-profissional';
```

### Problema: RLS bloqueando operação
```sql
-- Verificar políticas ativas
SELECT schemaname, tablename, policyname, permissive, roles, cmd
FROM pg_policies
WHERE tablename = 'nome-da-tabela';

-- Desabilitar RLS temporariamente (APENAS PARA DEBUG)
ALTER TABLE nome_da_tabela DISABLE ROW LEVEL SECURITY;

-- Reabilitar RLS
ALTER TABLE nome_da_tabela ENABLE ROW LEVEL SECURITY;
```

## Limpeza e Manutenção

### Remover Profissionais Inativos Antigos (>90 dias)
```sql
-- Ver profissionais inativos há mais de 90 dias
SELECT id, name, updated_at
FROM professionals
WHERE is_active = false 
AND updated_at < NOW() - INTERVAL '90 days';

-- Deletar (CUIDADO!)
-- DELETE FROM professionals
-- WHERE is_active = false 
-- AND updated_at < NOW() - INTERVAL '90 days';
```

### Limpar Vínculos Órfãos
```sql
-- Ver vínculos com profissionais inativos
SELECT sp.id, s.name as service, p.name as professional
FROM service_professionals sp
JOIN services s ON s.id = sp.service_id
JOIN professionals p ON p.id = sp.professional_id
WHERE p.is_active = false;

-- Remover vínculos órfãos
DELETE FROM service_professionals
WHERE professional_id IN (
  SELECT id FROM professionals WHERE is_active = false
);
```

### Backup Antes de Mudanças Importantes
```bash
# Backup do banco
pg_dump -h localhost -U postgres -d nome_do_banco > backup_$(date +%Y%m%d).sql

# Restaurar backup
psql -h localhost -U postgres -d nome_do_banco < backup_20260317.sql
```

## Monitoramento

### Ver Atividade Recente
```sql
-- Profissionais criados recentemente
SELECT name, role, created_at
FROM professionals
WHERE created_at > NOW() - INTERVAL '7 days'
ORDER BY created_at DESC;

-- Vínculos criados recentemente
SELECT 
  s.name as service,
  p.name as professional,
  sp.created_at
FROM service_professionals sp
JOIN services s ON s.id = sp.service_id
JOIN professionals p ON p.id = sp.professional_id
WHERE sp.created_at > NOW() - INTERVAL '7 days'
ORDER BY sp.created_at DESC;
```

### Estatísticas Gerais
```sql
-- Resumo do sistema
SELECT 
  COUNT(DISTINCT CASE WHEN role = 'admin' THEN id END) as total_accounts,
  COUNT(DISTINCT CASE WHEN role = 'staff' AND is_active = true THEN id END) as total_staff,
  COUNT(DISTINCT CASE WHEN role = 'staff' AND is_active = false THEN id END) as inactive_staff,
  (SELECT COUNT(*) FROM services WHERE is_active = true) as total_services,
  (SELECT COUNT(*) FROM service_professionals) as total_links,
  (SELECT COUNT(*) FROM appointments WHERE appointment_date >= CURRENT_DATE) as future_appointments
FROM professionals;
```

## Acessos Rápidos

### URLs Importantes
```
Gerenciamento de Equipe: http://localhost:5173/app/team
Dashboard: http://localhost:5173/app
Serviços: http://localhost:5173/app/services
Agendamentos: http://localhost:5173/app/schedule
```

### Atalhos de Desenvolvimento
```bash
# Abrir VS Code na pasta do projeto
code .

# Ver logs do servidor
npm run dev | grep -i error

# Limpar cache do navegador
# Chrome: Ctrl+Shift+Delete
# Firefox: Ctrl+Shift+Delete
```

## Referências

- [Documentação Supabase RLS](https://supabase.com/docs/guides/auth/row-level-security)
- [PostgreSQL Policies](https://www.postgresql.org/docs/current/sql-createpolicy.html)
- [React Router](https://reactrouter.com/)
- [Shadcn/ui](https://ui.shadcn.com/)

