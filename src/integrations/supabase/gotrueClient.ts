// Este arquivo agora apenas re-exporta do cliente singleton
import { supabase, supabasePublic } from './singletonClient';

// Exporta os clientes para manter compatibilidade com código existente
export { supabase, supabasePublic };
