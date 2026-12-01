-- Fix WhatsApp public access for booking page
-- Permite que a página pública de agendamento verifique se o profissional tem WhatsApp configurado

-- Política para permitir acesso público de leitura às conexões WhatsApp (apenas status)
DROP POLICY IF EXISTS "Public can check whatsapp connection status" ON whatsapp_connection;
CREATE POLICY "Public can check whatsapp connection status" ON whatsapp_connection
    FOR SELECT USING (true);

-- Política para permitir acesso público de leitura às configurações WhatsApp (apenas status)
DROP POLICY IF EXISTS "Public can check whatsapp config status" ON whatsapp_configs;
CREATE POLICY "Public can check whatsapp config status" ON whatsapp_configs
    FOR SELECT USING (true);

-- Comentário explicativo
COMMENT ON POLICY "Public can check whatsapp connection status" ON whatsapp_connection IS 
'Permite que a página pública de agendamento verifique se o profissional tem WhatsApp conectado';

COMMENT ON POLICY "Public can check whatsapp config status" ON whatsapp_configs IS 
'Permite que a página pública de agendamento verifique se o profissional tem confirmações WhatsApp habilitadas';