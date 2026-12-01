const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

// Read config to get keys
const fileContent = fs.readFileSync('/www/wwwroot/agenda_livre/.env', 'utf8');
const urlMatch = fileContent.match(/VITE_SUPABASE_URL\s*=\s*['"]([^'"]+)['"]/);
const keyMatch = fileContent.match(/VITE_SUPABASE_SERVICE_ROLE_KEY\s*=\s*['"]([^'"]+)['"]/);

if (!urlMatch || !keyMatch) {
  console.error("Could not find Supabase URL or Key");
  process.exit(1);
}

const supabase = createClient(urlMatch[1], keyMatch[1]);

async function checkUser() {
  console.log("Looking up user with email containing safetybr79...");
  
  const { data: { users }, error } = await supabase.auth.admin.listUsers();
  if (error) {
    console.error("Error listing users:", error);
    return;
  }
  
  const safetyUser = users.find(u => u.email && u.email.includes('safetybr79'));
  if (safetyUser) {
    console.log("Found user:", safetyUser.id, safetyUser.email);
    await checkConnections(safetyUser.id);
  } else {
    console.log("Could not find user in auth.users.");
  }
}

async function checkConnections(userId) {
  const { data: profs } = await supabase
    .from('professionals')
    .select('*')
    .eq('user_id', userId);
  
  console.log("\nProfessionals for this user:");
  profs?.forEach(p => console.log(`- ID: ${p.id}, Name: ${p.name}`));

  for (const prof of profs || []) {
    console.log(`\nChecking whatsapp_connection for professional_id: ${prof.id}`);
    const { data: conns } = await supabase
      .from('whatsapp_connection')
      .select('*')
      .eq('professional_id', prof.id);
      
    console.log("Connections found:", conns?.length || 0);
    conns?.forEach(c => {
      console.log(`- ID: ${c.id}, Instance: ${c.instance_name}, Status: ${c.status}`);
    });
    
    console.log(`\nChecking whatsapp_configs for professional_id: ${prof.id}`);
    const { data: confs } = await supabase
      .from('whatsapp_configs')
      .select('*')
      .eq('professional_id', prof.id);
      
    console.log("Configs found:", confs?.length || 0);
    confs?.forEach(c => {
      console.log(`- ID: ${c.id}, Enabled: ${c.is_enabled}`);
    });
  }
}

checkUser();
