-- BLOCO 4: Conceder permissões (EXECUTE POR ÚLTIMO)
GRANT EXECUTE ON FUNCTION register_stripe_payment(UUID, TEXT, INTEGER, TEXT, TEXT, TIMESTAMP WITH TIME ZONE, TEXT) TO service_role;

GRANT EXECUTE ON FUNCTION get_last_stripe_payment(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION get_last_stripe_payment(UUID) TO authenticated;

GRANT EXECUTE ON FUNCTION get_user_payment_history(UUID, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION get_user_payment_history(UUID) TO authenticated;

-- Teste final
SELECT 'Todas as funções criadas e permissões concedidas!' as resultado;