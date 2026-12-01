const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function fixSafetyBr79() {
  console.log("Fixing safetybr79 whatsapp connection...");
  
  // Professional SafertyBr79
  const profId = '87aebc36-62b9-4481-bb3b-4b997b8149b2';
  const newInstanceName = `agenda_livre_${profId.replace(/-/g, '_')}`;
  
  // Find current connection
  const { data: conns } = await supabase
    .from('whatsapp_connection')
    .select('*')
    .eq('professional_id', profId);
    
  if (conns && conns.length > 0) {
    const oldConn = conns[0];
    console.log(`Found old connection: ${oldConn.instance_name}`);
    
    // Update the instance name to the correct format
    const { error: updateErr } = await supabase
      .from('whatsapp_connection')
      .update({ instance_name: newInstanceName })
      .eq('id', oldConn.id);
      
    if (updateErr) {
      console.error("Error updating connection:", updateErr);
    } else {
      console.log(`Successfully updated instance_name to ${newInstanceName}`);
      console.log("NOTE: The user will need to reconnect their WhatsApp in the panel because the instance name on Evolution API has changed.");
    }
  } else {
    console.log("No connection found to fix.");
  }
}

fixSafetyBr79();