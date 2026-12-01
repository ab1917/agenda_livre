import { supabase } from '../src/integrations/supabase/client.ts';

async function checkTableExists() {
  const { data, error } = await supabase.rpc('table_exists', { 
    table_name: 'profissionals' 
  });

  if (error) {
    console.error('Error checking table:', error);
    return;
  }

  console.log('Table exists:', data);
}

checkTableExists();
