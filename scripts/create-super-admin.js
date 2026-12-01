/**
 * Script para criar um usuário super admin no Supabase
 * 
 * Este script deve ser executado com Node.js e requer as credenciais
 * de serviço do Supabase (SERVICE_ROLE_KEY) para criar o usuário com
 * privilégios administrativos.
 * 
 * Uso:
 * node create-super-admin.js admin@exemplo.com senha123 "Nome do Admin"
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

// Argumentos da linha de comando
const email = process.argv[2];
const password = process.argv[3];
const name = process.argv[4];

if (!email || !password || !name) {
  console.error('Uso: node create-super-admin.js email senha "Nome do Admin"');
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

async function createSuperAdmin() {
  try {
    // Verificar variáveis de ambiente
    const supabaseUrl = process.env.VITE_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error('Variáveis de ambiente VITE_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são necessárias');
      console.error('Adicione-as ao arquivo .env na raiz do projeto');
      process.exit(1);
    }

    // Criar cliente Supabase com chave de serviço
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log(`\nCriando usuário super admin: ${email}`);
    console.log('----------------------------------');

    // Verificar se o usuário já existe
    const { data: existingUsers, error: searchError } = await supabase
      .from('users')
      .select('id')
      .eq('email', email);

    if (searchError) {
      throw new Error(`Erro ao verificar usuário existente: ${searchError.message}`);
    }

    if (existingUsers && existingUsers.length > 0) {
      console.log(`\n⚠️ Usuário com email ${email} já existe.`);
      console.log('Atualizando para super_admin...');

      // Atualizar usuário existente para super_admin
      const { error: updateError } = await supabase.auth.admin.updateUserById(
        existingUsers[0].id,
        {
          user_metadata: { role: 'super_admin', name },
          email: email,
        }
      );

      if (updateError) {
        throw new Error(`Erro ao atualizar usuário: ${updateError.message}`);
      }

      console.log(`\n✅ Usuário ${email} atualizado com sucesso para super_admin!`);
      return;
    }

    // Criar novo usuário
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        role: 'super_admin',
        name
      }
    });

    if (error) {
      throw new Error(`Erro ao criar usuário: ${error.message}`);
    }

    console.log('\n✅ Usuário super admin criado com sucesso!');
    console.log(`\nDetalhes do usuário:`);
    console.log(`- Email: ${email}`);
    console.log(`- Nome: ${name}`);
    console.log(`- ID: ${data.user.id}`);
    console.log(`- Papel: super_admin`);
    console.log('\nVocê pode fazer login em: /admin/login');

  } catch (error) {
    console.error(`\n❌ Erro: ${error.message}`);
    process.exit(1);
  }
}

createSuperAdmin();
