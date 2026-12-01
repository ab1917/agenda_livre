/**
 * Script para criar um usuário super admin no Supabase
 * usando a API de autenticação padrão
 * 
 * Este script usa a chave anônima do Supabase e cria um usuário
 * normal, depois atualiza seus metadados para ter o papel de super_admin.
 * 
 * Uso:
 * node create-admin-user.js admin@exemplo.com senha123 "Nome do Admin"
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { argv } from 'process';

// Configurar dotenv com o caminho correto para o arquivo .env
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: `${dirname(__dirname)}/.env` });

// Argumentos da linha de comando
const email = argv[2];
const password = argv[3];
const name = argv[4];

if (!email || !password || !name) {
  console.error('Uso: node create-admin-user.js email senha "Nome do Admin"');
  process.exit(1);
}

// Validação básica do email
if (!email.includes('@') || email.length < 5) {
  console.error('Email inválido');
  process.exit(1);
}

// Validação básica da senha
if (password.length < 8) {
  console.error('A senha deve ter pelo menos 8 caracteres');
  process.exit(1);
}

const createSuperAdmin = async () => {
  try {
    // Verificar variáveis de ambiente
    const supabaseUrl = process.env.VITE_SUPABASE_URL;
    const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error('Variáveis de ambiente VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY são necessárias');
      console.error('Verifique se elas estão definidas no arquivo .env');
      process.exit(1);
    }

    // Criar cliente Supabase com chave anônima
    const supabase = createClient(supabaseUrl, supabaseAnonKey);

    console.log(`\nCriando usuário super admin: ${email}`);
    console.log('----------------------------------');

    // 1. Registrar o usuário
    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          role: 'super_admin',
          name: name
        }
      }
    });

    if (signUpError) {
      // Se o erro for que o usuário já existe, tentamos fazer login
      if (signUpError.message.includes('already registered')) {
        console.log(`\nUsuário ${email} já existe. Tentando fazer login...`);
        
        // Fazer login com o usuário existente
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (signInError) {
          throw new Error(`Erro ao fazer login: ${signInError.message}`);
        }

        // Atualizar os metadados do usuário
        const { error: updateError } = await supabase.auth.updateUser({
          data: {
            role: 'super_admin',
            name: name
          }
        });

        if (updateError) {
          throw new Error(`Erro ao atualizar usuário: ${updateError.message}`);
        }

        console.log(`\n✅ Usuário ${email} atualizado com sucesso para super_admin!`);
        console.log(`\nDetalhes do usuário:`);
        console.log(`- Email: ${email}`);
        console.log(`- Nome: ${name}`);
        console.log(`- ID: ${signInData.user.id}`);
        console.log(`- Papel: super_admin`);
        
        // Fazer logout
        await supabase.auth.signOut();
        return;
      } else {
        throw new Error(`Erro ao registrar usuário: ${signUpError.message}`);
      }
    }

    console.log('\n✅ Usuário super admin criado com sucesso!');
    console.log(`\nDetalhes do usuário:`);
    console.log(`- Email: ${email}`);
    console.log(`- Nome: ${name}`);
    console.log(`- ID: ${signUpData.user.id}`);
    console.log(`- Papel: super_admin`);
    console.log('\nVocê pode fazer login em: /admin/login');

    // Importante: Confirmar o email manualmente no Supabase
    console.log('\n⚠️ IMPORTANTE: Você precisa confirmar o email do usuário no painel do Supabase');
    console.log('ou usar a API de administração para confirmar o email automaticamente.');

  } catch (error) {
    console.error(`\n❌ Erro: ${error.message}`);
    process.exit(1);
  }
}

createSuperAdmin();
