import { supabase, supabasePublic } from '@/integrations/supabase/client';

// Re-export the supabase clients for easier importing
export { supabase, supabasePublic };

// Default export for backward compatibility
export default supabase;
