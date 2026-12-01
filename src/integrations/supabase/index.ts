// Arquivo central: reexporta o cliente singleton para evitar instâncias duplicadas
import { supabase, supabasePublic, resetSupabaseClients } from './singletonClient';

export { supabase, supabasePublic, resetSupabaseClients };
