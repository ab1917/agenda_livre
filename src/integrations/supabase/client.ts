
// Este arquivo agora apenas re-exporta do cliente singleton
import { supabase, supabasePublic, resetSupabaseClients } from './singletonClient';

// Exporta o cliente para manter compatibilidade com código existente
export { supabase, supabasePublic, resetSupabaseClients };
