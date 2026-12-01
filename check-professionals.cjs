const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function checkProfessionals() {
  try {
    const { data, error } = await supabase
      .from('professionals')
      .select('id, name, whatsapp_number, evolution_instance_id, plan');
    
    if (error) {
      console.log('Erro:', error);
      return;
    }
    
    console.log('Total de profissionais:', data.length);
    console.log('\nDetalhes dos profissionais:');
    
    data.forEach((p, index) => {
      console.log(`${index + 1}. ${p.name}`);
      console.log(`   ID: ${p.id}`);
      console.log(`   WhatsApp: ${p.whatsapp_number || 'Não configurado'}`);
      console.log(`   Instance ID: ${p.evolution_instance_id || 'Não configurado'}`);
      console.log(`   Plano: ${p.plan || 'Não definido'}`);
      console.log();
    });
    
    // Verificar quantos têm WhatsApp configurado
    const withWhatsApp = data.filter(p => p.whatsapp_number && p.evolution_instance_id);
    console.log(`Profissionais com WhatsApp configurado: ${withWhatsApp.length}/${data.length}`);
    
  } catch (error) {
    console.error('Erro ao verificar profissionais:', error.message);
  }
}

checkProfessionals();