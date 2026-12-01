import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fetch from 'node-fetch';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

const instances = [
  'prof_87aebc36_62b9_4481_bb3b_4b997b8149b2',
  'prof_cfa132bd_c693_44ab_9ea0_f9bcb715cdcd'
];

async function syncWithAuth() {
  console.log('🔐 Fazendo login...');
  
  // Login com usuário de teste
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email: process.env.TEST_USER_EMAIL,
    password: process.env.TEST_USER_PASSWORD
  });
  
  if (authError) {
    console.log('❌ Erro no login:', authError.message);
    return;
  }
  
  console.log('✅ Login realizado com sucesso!');
  console.log('👤 Usuário:', authData.user.email);
  
  console.log('\n🔄 Sincronizando instâncias conectadas...');
  
  for (const instanceName of instances) {
    console.log(`\n=== Sincronizando ${instanceName} ===`);
    
    try {
      // Verificar status na Evolution API
      const response = await fetch(`${process.env.EVOLUTION_API_URL}/instance/connectionState/${instanceName}`, {
        headers: {
          'apikey': process.env.EVOLUTION_API_KEY
        }
      });
      
      if (!response.ok) {
        console.log(`❌ Erro ao consultar Evolution API: ${response.status}`);
        continue;
      }
      
      const apiData = await response.json();
      console.log('📡 Status na Evolution API:', apiData.state);
      
      if (apiData.state === 'open') {
        // Buscar detalhes da instância
        const detailsResponse = await fetch(`${process.env.EVOLUTION_API_URL}/instance/fetchInstances?instanceName=${instanceName}`, {
          headers: {
            'apikey': process.env.EVOLUTION_API_KEY
          }
        });
        
        let phoneNumber = null;
        let professionalName = null;
        
        if (detailsResponse.ok) {
          const details = await detailsResponse.json();
          if (details && details.length > 0) {
            const instanceDetails = details[0];
            phoneNumber = instanceDetails.ownerJid?.replace('@s.whatsapp.net', '');
            professionalName = instanceDetails.profileName;
            console.log('📱 Detalhes:', { phoneNumber, professionalName });
          }
        }
        
        // Extrair professional_id do instance_name
        const professionalId = instanceName.replace('prof_', '').replace(/_/g, '-');
        
        // Primeiro, verificar se já existe
        const { data: existing } = await supabase
          .from('whatsapp_connection')
          .select('id')
          .eq('instance_name', instanceName)
          .single();
        
        let result;
        if (existing) {
          // Atualizar registro existente
          result = await supabase
            .from('whatsapp_connection')
            .update({
              professional_name: professionalName,
              status: 'connected',
              phone_number: phoneNumber,
              phone_connected: true,
              last_connected_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            })
            .eq('instance_name', instanceName);
        } else {
          // Inserir novo registro
          result = await supabase
            .from('whatsapp_connection')
            .insert({
              instance_name: instanceName,
              professional_id: professionalId,
              professional_name: professionalName,
              status: 'connected',
              phone_number: phoneNumber,
              phone_connected: true,
              last_connected_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            });
        }
        
        if (result.error) {
          console.log('❌ Erro ao sincronizar:', result.error);
        } else {
          console.log('✅ Sincronizado com sucesso!');
        }
      } else {
        console.log('⚠️ Instância não está conectada na Evolution API');
      }
    } catch (error) {
      console.log('❌ Erro:', error.message);
    }
  }
  
  // Verificar resultado
  console.log('\n=== Verificando resultado ===');
  try {
    const { data: result, error: verifyError } = await supabase
      .from('whatsapp_connection')
      .select('instance_name, status, phone_number, professional_name')
      .in('instance_name', instances);
    
    if (verifyError) {
      console.log('Erro ao verificar resultado:', verifyError);
    } else {
      console.log('📊 Conexões no banco:', result);
    }
  } catch (error) {
    console.log('❌ Erro na verificação:', error.message);
  }
  
  // Logout
  await supabase.auth.signOut();
  console.log('\n👋 Logout realizado.');
}

syncWithAuth().catch(console.error);