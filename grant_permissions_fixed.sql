-- BLOCO 4 CORRIGIDO: Conceder permissões (EXECUTE POR ÚLTIMO)

-- Permissões para register_stripe_payment
GRANT EXECUTE ON FUNCTION register_stripe_payment(UUID, TEXT, INTEGER, TEXT, TEXT, TIMESTAMP WITH TIME ZONE, TEXT) TO service_role;

-- Permissões para get_last_stripe_payment
GRANT EXECUTE ON FUNCTION get_last_stripe_payment(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION get_last_stripe_payment(UUID) TO authenticated;

-- Permissões para get_user_payment_history (CORRIGIDO - com 2 parâmetros)
GRANT EXECUTE ON FUNCTION get_user_payment_history(UUID, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION get_user_payment_history(UUID, INTEGER) TO authenticated;

-- Teste final
SELECT 'Todas as funções criadas e permissões concedidas!' as resultado;