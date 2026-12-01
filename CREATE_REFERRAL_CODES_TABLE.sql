-- Tabela de códigos de indicação
CREATE TABLE IF NOT EXISTS referral_codes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  code VARCHAR(20) NOT NULL UNIQUE,
  uses_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de indicações realizadas
CREATE TABLE IF NOT EXISTS referrals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  referral_code_id UUID NOT NULL REFERENCES referral_codes(id) ON DELETE CASCADE,
  referred_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  referred_email TEXT,
  plan_activated TEXT,
  discount_applied BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_referral_codes_user_id ON referral_codes(user_id);
CREATE INDEX IF NOT EXISTS idx_referral_codes_code ON referral_codes(code);
CREATE INDEX IF NOT EXISTS idx_referrals_code_id ON referrals(referral_code_id);

-- RLS
ALTER TABLE referral_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own referral codes" ON referral_codes;
DROP POLICY IF EXISTS "Users can insert own referral codes" ON referral_codes;
DROP POLICY IF EXISTS "Users can update own referral codes" ON referral_codes;
DROP POLICY IF EXISTS "Anyone can validate referral codes" ON referral_codes;
DROP POLICY IF EXISTS "Anyone can insert referrals" ON referrals;
DROP POLICY IF EXISTS "Users can view own referrals" ON referrals;

CREATE POLICY "Users can manage own referral codes" ON referral_codes
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Anyone can read referral codes" ON referral_codes
  FOR SELECT USING (true);

CREATE POLICY "Anyone can insert referrals" ON referrals
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can view own referrals" ON referrals
  FOR SELECT USING (
    referral_code_id IN (
      SELECT id FROM referral_codes WHERE user_id = auth.uid()
    )
  );

-- Função para incrementar usos do código de indicação
CREATE OR REPLACE FUNCTION increment_referral_uses(p_code_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE referral_codes
  SET uses_count = uses_count + 1, updated_at = NOW()
  WHERE id = p_code_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
