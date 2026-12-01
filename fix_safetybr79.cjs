const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');

const fileContent = fs.readFileSync('/www/wwwroot/agenda_livre/.env', 'utf8');
const urlMatch = fileContent.match(/VITE_SUPABASE_URL\s*=\s*['"]([^'"]+)['"]/);
const keyMatch = fileContent.match(/VITE_SUPABASE_SERVICE_ROLE_KEY\s*=\s*['"]([^'"]+)['"]/);

const supabase = createClient(urlMatch[1], keyMatch[1]);

async function checkSchema() {
  const { data, error } = await supabase.rpc('get_schema_info'); // if exists, or just query information_schema
  
  // Let's just duplicate the connection for the other professionals of safetybr79
  const userId = '612985af-b040-4c72-8d78-ccbe038973b1';
  
  const { data: profs } = await supabase
    .from('professionals')
    .select('*')
    .eq('user_id', userId);
    
  const { data: conns } = await supabase
    .from('whatsapp_connection')
    .select('*')
    .in('professional_id', profs.map(p => p.id));
    
  console.log("Existing connections:", conns);
  
  if (conns.length === 1) {
    const baseConn = conns[0];
    for (const prof of profs) {
      if (prof.id !== baseConn.professional_id) {
        console.log(`Creating connection for ${prof.name} (${prof.id})`);
        const { error: insErr } = await supabase
          .from('whatsapp_connection')
          .insert({
            professional_id: prof.id,
            instance_name: baseConn.instance_name,
            instance_id: baseConn.instance_id,
            status: baseConn.status,
            qr_code: baseConn.qr_code,
            updated_at: new Date().toISOString()
          });
        if (insErr) console.error("Error inserting connection:", insErr);
        
        // Also config
        const { data: confs } = await supabase
          .from('whatsapp_configs')
          .select('*')
          .eq('professional_id', baseConn.professional_id);
          
        if (confs && confs.length > 0) {
          const baseConf = confs[0];
          console.log(`Creating config for ${prof.name} (${prof.id})`);
          const { error: confErr } = await supabase
            .from('whatsapp_configs')
            .insert({
              professional_id: prof.id,
              is_enabled: baseConf.is_enabled,
              confirmation_message: baseConf.confirmation_message,
              reminder_message: baseConf.reminder_message,
              cancellation_message: baseConf.cancellation_message,
              reminder_hours_before: baseConf.reminder_hours_before
            });
          if (confErr) console.error("Error inserting config:", confErr);
        }
      }
    }
  }
}

checkSchema();
