-- Inserir configuração de pagamento para Abraão Silva
INSERT INTO payment_settings (
  professional_id,
  provider,
  access_token,
  public_key,
  webhook_url,
  is_active,
  max_installments,
  accepts_credit_card,
  accepts_pix
) VALUES (
  'cfa132bd-c693-44ab-9ea0-f9bcb715cdcd', -- ID do Abraão Silva
  'pagseguro',
  'TEST-pagseguro-access-token-abraao',
  'TEST-pagseguro-public-key-abraao',
  'https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/pagseguro-webhook',
  true,
  12,
  true,
  true
);