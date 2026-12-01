/**
 * Configuração centralizada do Supabase
 * Este arquivo garante que as chaves corretas sejam usadas em toda a aplicação
 */

// Chaves de API do Supabase obtidas das variáveis de ambiente
// IMPORTANTE: Nunca hardcode chaves de API neste arquivo, especialmente a serviceRoleKey
export const SUPABASE_CONFIG = {
  url: import.meta.env.VITE_SUPABASE_URL || "",
  anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || ""
};

// Validar configurações críticas
if (!SUPABASE_CONFIG.url || !SUPABASE_CONFIG.anonKey) {
  console.warn(`
    ⚠️ Configuração do Supabase incompleta.
    Verifique se as variáveis VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY estão definidas no arquivo .env
  `);
}

// Exportar as chaves para uso em toda a aplicação
export const SUPABASE_URL = SUPABASE_CONFIG.url;
export const SUPABASE_ANON_KEY = SUPABASE_CONFIG.anonKey;
