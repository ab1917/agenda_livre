import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkLogs() {
  const { data: logs, error } = await supabase
    .from('automation_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(5);

  if (error) { console.error(error); return; }

  logs.forEach((log, i) => {
    console.log(`\n--- Log ${i + 1} ---`);
    console.log('event_type:', log.event_type);
    console.log('status:', log.status);
    console.log('event_data:', JSON.stringify(log.event_data, null, 2));
    console.log('metadata:', JSON.stringify(log.metadata, null, 2));
  });
}

checkLogs().catch(console.error);
