-- Política RLS para permitir UPDATE público de appointments recém-criados
-- Permite atualizar appointments criados nos últimos 10 minutos
-- Usado para atualizar payment_method e status após criação pública

CREATE POLICY "public_update_recent_appointments"
ON appointments
FOR UPDATE
TO anon, authenticated
USING (
  -- Permite atualizar apenas appointments criados nos últimos 10 minutos
  created_at >= NOW() - INTERVAL '10 minutes'
)
WITH CHECK (
  -- Permite atualizar apenas appointments criados nos últimos 10 minutos
  created_at >= NOW() - INTERVAL '10 minutes'
);

-- Comentário explicativo
COMMENT ON POLICY "public_update_recent_appointments" ON appointments IS 
'Permite que usuários anônimos atualizem appointments recém-criados (últimos 10 minutos). Usado para atualizar payment_method e status após criação via agendamento público.';
