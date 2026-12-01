// Configuração do n8n
export const N8N_CONFIG = {
  WEBHOOK_URL: 'https://n8n.ab7digital.com.br/webhook/whatsapp/confirmation',
  MANAGEMENT_URL: 'https://n8n.ab7digital.com.br/webhook/whatsapp/management',
  API_KEY: 'ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd'
};

// Headers para autenticação do n8n
export const N8N_HEADERS = {
  'Content-Type': 'application/json',
  'apikey': N8N_CONFIG.API_KEY
};