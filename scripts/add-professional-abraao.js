// Script para adicionar o profissional Abraão Silva ao Supabase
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

// Dados do profissional
const professional = {
  name: 'Abraão Silva',
  slug: 'abraao-silva',
  bio: 'Especialista em cortes masculinos com mais de 10 anos de experiência.',
  avatar_url: 'https://randomuser.me/api/portraits/men/32.jpg',
  // Não incluir o campo 'active' se ele não existir na tabela
};

// Dados do serviço
const service = {
  name: 'Corte Masculino',
  description: 'Corte masculino tradicional com acabamento perfeito.',
  price: 50,
  duration: 30, // duração em minutos
  is_active: true,
};

async function addProfessionalAndService() {
  try {
    console.log('🔍 Verificando se o profissional já existe...');
    
    // Verificar se o profissional já existe
    const { data: existingProf, error: checkError } = await supabase
      .from('professionals')
      .select('id')
      .eq('slug', professional.slug)
      .maybeSingle();
    
    if (checkError) {
      console.error('❌ Erro ao verificar profissional:', checkError);
      return;
    }
    
    let professionalId;
    
    if (existingProf) {
      console.log('✅ Profissional já existe:', existingProf);
      professionalId = existingProf.id;
    } else {
      console.log('🔧 Adicionando profissional...');
      
      // Adicionar profissional
      const { data: newProf, error: profError } = await supabase
        .from('professionals')
        .insert(professional)
        .select()
        .single();
      
      if (profError) {
        console.error('❌ Erro ao adicionar profissional:', profError);
        
        // Tentar adicionar sem o campo is_active se for esse o problema
        if (profError.message.includes('active')) {
          console.log('🔄 Tentando adicionar sem o campo active...');
          
          const { data: newProfRetry, error: profRetryError } = await supabase
            .from('professionals')
            .insert({
              name: professional.name,
              slug: professional.slug,
              bio: professional.bio,
              avatar_url: professional.avatar_url
            })
            .select()
            .single();
          
          if (profRetryError) {
            console.error('❌ Erro na segunda tentativa:', profRetryError);
            return;
          }
          
          professionalId = newProfRetry.id;
          console.log('✅ Profissional adicionado com sucesso:', newProfRetry);
        } else {
          return;
        }
      } else {
        professionalId = newProf.id;
        console.log('✅ Profissional adicionado com sucesso:', newProf);
      }
    }
    
    // Verificar se o serviço já existe
    console.log('🔍 Verificando se o serviço já existe...');
    
    const { data: existingService, error: serviceCheckError } = await supabase
      .from('services')
      .select('id')
      .eq('professional_id', professionalId)
      .eq('name', service.name)
      .maybeSingle();
    
    if (serviceCheckError) {
      console.error('❌ Erro ao verificar serviço:', serviceCheckError);
      return;
    }
    
    if (existingService) {
      console.log('✅ Serviço já existe:', existingService);
    } else {
      console.log('🔧 Adicionando serviço...');
      
      // Adicionar serviço
      const { data: newService, error: serviceError } = await supabase
        .from('services')
        .insert({
          ...service,
          professional_id: professionalId
        })
        .select()
        .single();
      
      if (serviceError) {
        console.error('❌ Erro ao adicionar serviço:', serviceError);
        return;
      }
      
      console.log('✅ Serviço adicionado com sucesso:', newService);
    }
    
    console.log('✅ Profissional e serviço configurados com sucesso!');
    
  } catch (error) {
    console.error('❌ Erro inesperado:', error);
  }
}

// Executar a função
addProfessionalAndService()
  .then(() => {
    console.log('✅ Script concluído');
  })
  .catch(error => {
    console.error('❌ Erro na execução do script:', error);
  });
