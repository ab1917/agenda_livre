// Configurações da Evolution API

// Configuração da Evolution API
export const EVOLUTION_API_CONFIG = {
  // URL base da Evolution API
  URL: import.meta.env.VITE_EVOLUTION_API_URL || 'https://evo.ab7digital.com.br',
  
  // Chave da API (token de integração)
  // Buscar exclusivamente do arquivo .env
  get KEY(): string {
    // Obter a chave apenas do arquivo .env
    const envKey = import.meta.env.VITE_EVOLUTION_API_KEY;
    
    // Verificar se a chave existe e não é a chave inválida conhecida
    if (envKey && envKey !== 'evolution123') {
      console.log('🔑 Usando chave da Evolution API do arquivo .env');
      return envKey;
    } else if (envKey === 'evolution123') {
      console.warn('⚠️ Ignorando chave inválida "evolution123" do arquivo .env');
    } else if (!envKey) {
      console.error('❌ Chave da API da Evolution não encontrada no arquivo .env');
    }
    
    // Se a chave não existir ou for inválida, retornar string vazia
    console.error('❌ A chave da API deve ser configurada no arquivo .env (VITE_EVOLUTION_API_KEY)');
    return '';
  },
  
  // URL do webhook N8N para receber eventos de conexão do WhatsApp
  N8N_WEBHOOK_URL: import.meta.env.VITE_N8N_WEBHOOK_URL || 'https://n8n.ab7digital.com.br/webhook/whatsapp-connection',
  
  // Token de autenticação para o webhook N8N
  WEBHOOK_AUTH_TOKEN: import.meta.env.VITE_N8N_WEBHOOK_AUTH_TOKEN || '',
  
  // URL da função Edge evolution-proxy do Supabase
  SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL || '',
  
  // URL do proxy da Evolution API (Edge Function Supabase)
  EVOLUTION_PROXY_URL: import.meta.env.VITE_EVOLUTION_PROXY_URL || 
    `${import.meta.env.VITE_SUPABASE_URL || 'https://dxurcwpunwrzispdckdh.supabase.co'}/functions/v1/evolution-proxy`,
  
  // Flag para usar acesso direto à Evolution API em vez do proxy
  // DEVE ser false em produção pois o CSP bloqueia chamadas diretas
  USE_DIRECT_ACCESS: false,
  
  // Nome da instância WhatsApp existente
  INSTANCE_NAME: 'agenda_livre',
  
  // Configurações adicionais para instâncias
  INSTANCE_CONFIG: {
    // Eventos para receber no webhook
    events: [
      'connection.update',
      'messages.upsert',
      'messages.update',
      'qr'
    ],
    // Flag para usar webhook por eventos
    webhookByEvents: true
  }
};