// Script para verificar e criar profissionais no Supabase
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Configurar dotenv
dotenv.config();

// Configuração do cliente Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkAndCreateProfessional() {
  try {
    console.log('Verificando profissionais existentes...');
    
    // Buscar todos os profissionais
    const { data: professionals, error } = await supabase
      .from('professionals')
      .select('*');
    
    if (error) {
      throw error;
    }
    
    console.log('Profissionais encontrados:', professionals.length);
    professionals.forEach(prof => {
      console.log(`- ID: ${prof.id}, Nome: ${prof.name}, Slug: ${prof.slug}`);
    });
    
    // Verificar se o profissional "abraao-silva" existe
    const abraaoExists = professionals.some(prof => prof.slug === 'abraao-silva');
    
    if (!abraaoExists) {
      console.log('Profissional "abraao-silva" não encontrado. Criando...');
      
      // Criar o profissional
      const { data: newProf, error: createError } = await supabase
        .from('professionals')
        .insert([
          { 
            name: 'Abraão Silva', 
            slug: 'abraao-silva',
            email: 'abraao.silva@exemplo.com',
            active: true,
            bio: 'Profissional especializado com vários anos de experiência.',
            avatar_url: 'https://randomuser.me/api/portraits/men/32.jpg'
          }
        ])
        .select();
      
      if (createError) {
        throw createError;
      }
      
      console.log('Profissional criado com sucesso:', newProf);
    } else {
      console.log('Profissional "abraao-silva" já existe no banco de dados.');
    }
    
  } catch (error) {
    console.error('Erro ao verificar/criar profissional:', error);
  }
}

// Executar a função
checkAndCreateProfessional();

