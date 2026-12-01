
import { supabase } from '@/integrations/supabase/client';

export const checkSupabaseHealth = async () => {
  try {
    const { data, error } = await supabase
      .from('professionals')
      .select('id')
      .limit(1);
    
    if (error) {
      console.error('Supabase health check failed:', error);
      return false;
    }
    
    console.log('✅ Supabase connection healthy');
    return true;
  } catch (error) {
    console.error('Supabase health check error:', error);
    return false;
  }
};

export const monitorSupabaseConnection = () => {
  // Check connection every 30 seconds
  setInterval(async () => {
    const isHealthy = await checkSupabaseHealth();
    if (!isHealthy) {
      console.warn('⚠️ Supabase connection issues detected');
    }
  }, 30000);
};
  