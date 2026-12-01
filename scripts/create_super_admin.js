/**
 * Script para criar um usuário Super Admin no Agenda Livre
 * 
 * Este script cria um novo usuário com papel de super_admin no sistema
 * Para executar: node scripts/create_super_admin.js email@exemplo.com senha123 "Nome do Admin"
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Configuração do Supabase
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_SERVICE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Erro: Variáveis de ambiente do Supabase não encontradas.');
  console.error('Certifique-se de que VITE_SUPABASE_URL e VITE_SUPABASE_SERVICE_KEY estão definidas no arquivo .env');
  process.exit(1);
}

// Inicializar cliente Supabase com chave de serviço (para acesso admin)
const supabase = createClient(supabaseUrl, supabaseKey);

async function createSuperAdmin() {
  try {
    // Obter argumentos da linha de comando
    const email = process.argv[2];
    const password = process.argv[3];
    const name = process.argv[4] || 'Super Admin';

    // Validar argumentos
    if (!email || !password) {
      console.error('❌ Erro: Email e senha são obrigatórios.');
      console.error('Uso: node scripts/create_super_admin.js email@exemplo.com senha123 "Nome do Admin"');
      process.exit(1);
    }

    console.log('🔧 Criando usuário Super Admin...');
    console.log(`📧 Email: ${email}`);
    console.log(`👤 Nome: ${name}`);

    // 1. Criar o usuário no Auth
    const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Confirmar email automaticamente
      user_metadata: {
        name,
        role: 'super_admin'
      }
    });

    if (authError) {
      console.error('❌ Erro ao criar usuário na autenticação:', authError.message);
      process.exit(1);
    }

    console.log('✅ Usuário criado com sucesso na autenticação');
    
    // 2. Inserir na tabela users com papel super_admin
    const { data: userData, error: userError } = await supabase
      .from('users')
      .insert([
        {
          id: authUser.user.id,
          email: email,
          name: name,
          role: 'super_admin',
          plan: 'enterprise', // Plano mais alto para super admin
          is_active: true,
          has_complete_profile: true
        }
      ])
      .select();

    if (userError) {
      console.error('❌ Erro ao inserir usuário na tabela users:', userError.message);
      console.error('⚠️ O usuário foi criado na autenticação, mas não foi adicionado à tabela users.');
      process.exit(1);
    }

    console.log('✅ Usuário adicionado à tabela users com papel super_admin');
    console.log('🎉 Super Admin criado com sucesso!');
    console.log(`🔑 ID: ${authUser.user.id}`);
    console.log('🚀 Você já pode fazer login com as credenciais fornecidas.');

  } catch (error) {
    console.error('❌ Erro inesperado:', error.message);
    process.exit(1);
  }
}

createSuperAdmin();
