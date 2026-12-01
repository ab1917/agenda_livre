// Script para adicionar um profissional de teste ao Supabase
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Carregar variáveis de ambiente
dotenv.config();

// Configurar cliente Supabase
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Variáveis de ambiente VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY são necessárias');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Profissional a ser adicionado
const professional = {
  name: 'Abraão Silva',
  slug: 'abraao-silva',
  email: 'abraao.silva@exemplo.com',
  phone: '5511999999999',
  bio: 'Profissional especializado com vários anos de experiência.',
  active: true,
  avatar_url: 'https://randomuser.me/api/portraits/men/32.jpg',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString()
};

// Serviço de exemplo para o profissional
const service = {
  name: 'Consulta Padrão',
  description: 'Consulta padrão de 1 hora',
  price: 150.00,
  duration: 60,
  is_active: true,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString()
};

// Função para adicionar o profissional
async function addProfessional() {
  try {
    console.log('🔍 Verificando se o profissional já existe...');
    
    // Verificar se o profissional já existe
    const { data: existingProfessional, error: checkError } = await supabase
      .from('professionals')
      .select('id')
      .eq('slug', professional.slug)
      .single();
    
    if (checkError && checkError.code !== 'PGRST116') {
      console.error('❌ Erro ao verificar profissional:', checkError);
      return;
    }
    
    if (existingProfessional) {
      console.log('✅ Profissional já existe com ID:', existingProfessional.id);
      return existingProfessional.id;
    }
    
    // Adicionar o profissional
    console.log('➕ Adicionando novo profissional...');
    const { data: newProfessional, error: insertError } = await supabase
      .from('professionals')
      .insert([professional])
      .select();
    
    if (insertError) {
      console.error('❌ Erro ao adicionar profissional:', insertError);
      return;
    }
    
    console.log('✅ Profissional adicionado com sucesso:', newProfessional[0]);
    
    // Adicionar serviço para o profissional
    if (newProfessional && newProfessional[0]) {
      const professionalId = newProfessional[0].id;
      
      console.log('➕ Adicionando serviço para o profissional...');
      const { data: newService, error: serviceError } = await supabase
        .from('services')
        .insert([{
          ...service,
          professional_id: professionalId
        }])
        .select();
      
      if (serviceError) {
        console.error('❌ Erro ao adicionar serviço:', serviceError);
      } else {
        console.log('✅ Serviço adicionado com sucesso:', newService[0]);
      }
      
      return professionalId;
    }
  } catch (error) {
    console.error('❌ Erro inesperado:', error);
  }
}

// Executar a função
addProfessional()
  .then(() => {
    console.log('✅ Script concluído');
  })
  .catch(error => {
    console.error('❌ Erro na execução do script:', error);
  });
