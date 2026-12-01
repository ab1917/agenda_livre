const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();
const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_SERVICE_ROLE_KEY);

async function run() {
  const { data, error } = await supabase.from('appointments')
    .select('id, appointment_time, service:services(duration)')
    .limit(3);
  console.log(JSON.stringify(data, null, 2));
}
run();
