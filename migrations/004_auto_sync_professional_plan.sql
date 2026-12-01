-- Migration: Auto-sync professionals.plan when subscription changes
-- Garante que professionals.plan sempre reflita o plano da assinatura ativa

-- Função para sincronizar plano do profissional quando assinatura muda
CREATE OR REPLACE FUNCTION sync_professional_plan_on_subscription_change()
RETURNS TRIGGER AS $$
DECLARE
  v_plan_code TEXT;
  v_user_id UUID;
BEGIN
  -- Buscar o código do plano
  SELECT code INTO v_plan_code
  FROM plans
  WHERE id = NEW.plan_id;

  -- Se não encontrou o plano, não fazer nada
  IF v_plan_code IS NULL THEN
    RAISE WARNING 'Plano não encontrado para plan_id: %', NEW.plan_id;
    RETURN NEW;
  END IF;

  -- Determinar o user_id (pode ser NEW.user_id ou OLD.user_id)
  v_user_id := COALESCE(NEW.user_id, OLD.user_id);

  -- Atualizar o plano do profissional
  UPDATE professionals
  SET 
    plan = LOWER(v_plan_code),
    plan_expires_at = NEW.current_period_end,
    updated_at = NOW()
  WHERE user_id = v_user_id;

  RAISE NOTICE 'Plano do profissional sincronizado: user_id=%, plan=%', v_user_id, LOWER(v_plan_code);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger para INSERT e UPDATE em subscriptions
DROP TRIGGER IF EXISTS trigger_sync_professional_plan_on_insert ON subscriptions;
CREATE TRIGGER trigger_sync_professional_plan_on_insert
  AFTER INSERT ON subscriptions
  FOR EACH ROW
  WHEN (NEW.status = 'active')
  EXECUTE FUNCTION sync_professional_plan_on_subscription_change();

DROP TRIGGER IF EXISTS trigger_sync_professional_plan_on_update ON subscriptions;
CREATE TRIGGER trigger_sync_professional_plan_on_update
  AFTER UPDATE OF plan_id, status ON subscriptions
  FOR EACH ROW
  WHEN (NEW.status = 'active' AND (OLD.plan_id IS DISTINCT FROM NEW.plan_id OR OLD.status IS DISTINCT FROM NEW.status))
  EXECUTE FUNCTION sync_professional_plan_on_subscription_change();

-- Comentários
COMMENT ON FUNCTION sync_professional_plan_on_subscription_change() IS 
  'Sincroniza automaticamente professionals.plan quando subscriptions.plan_id ou status muda';

COMMENT ON TRIGGER trigger_sync_professional_plan_on_insert ON subscriptions IS 
  'Sincroniza professionals.plan quando nova assinatura ativa é criada';

COMMENT ON TRIGGER trigger_sync_professional_plan_on_update ON subscriptions IS 
  'Sincroniza professionals.plan quando assinatura é atualizada (upgrade/downgrade)';
