import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkStructure() {
  // Check appointments table structure
  const { data: apt, error: aptError } = await supabase
    .from('appointments')
    .select('*')
    .limit(1);

  if (aptError) { console.error('appointments error:', aptError); }
  else if (apt && apt.length > 0) {
    console.log('=== APPOINTMENTS COLUMNS ===');
    console.log(Object.keys(apt[0]).join(', '));
    console.log('\nSample row:');
    console.log(JSON.stringify(apt[0], null, 2));
  }

  // Check the specific appointment from the log
  const { data: specific, error: specificError } = await supabase
    .from('appointments')
    .select('*')
    .eq('id', '827eb601-d482-4548-a527-3c7dfade04dd')
    .single();

  if (specificError) { console.error('specific appointment error:', specificError); }
  else {
    console.log('\n=== SPECIFIC APPOINTMENT ===');
    console.log(JSON.stringify(specific, null, 2));
  }

  // Check if clients table exists
  const { data: clients, error: clientsError } = await supabase
    .from('clients')
    .select('*')
    .limit(1);

  if (clientsError) { console.log('\nclients table error:', clientsError.message); }
  else if (clients && clients.length > 0) {
    console.log('\n=== CLIENTS COLUMNS ===');
    console.log(Object.keys(clients[0]).join(', '));
  }

  // Check recent automation logs with full data
  const { data: logs, error: logsError } = await supabase
    .from('automation_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(3);

  if (logsError) { console.error('logs error:', logsError); }
  else {
    console.log('\n=== RECENT AUTOMATION LOGS ===');
    logs.forEach((log, i) => {
      console.log(`\n--- Log ${i+1} ---`);
      console.log('event_type:', log.event_type);
      console.log('status:', log.status);
      console.log('event_data:', JSON.stringify(log.event_data, null, 2));
      console.log('metadata:', JSON.stringify(log.metadata, null, 2));
    });
  }
}

checkStructure().catch(console.error);
