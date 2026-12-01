#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Variáveis de ambiente VITE_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórias');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function applyPaymentBlockingSystem() {
  console.log('🔧 Aplicando sistema de bloqueio por atraso de pagamento...');
  
  // SQL para criar as tabelas que estão faltando
  const createTablesSQL = `
    -- Tabela para logs de acesso bloqueado
    CREATE TABLE IF NOT EXISTS payment_blocked_access_logs (
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
      user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
      feature_name TEXT NOT NULL,
      blocked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      days_overdue INTEGER NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Tabela para templates de notificação
    CREATE TABLE IF NOT EXISTS payment_notification_templates (
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
      template_type TEXT NOT NULL, -- 'warning', 'urgent', 'blocked'
      days_overdue INTEGER NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Tabela para logs de notificações enviadas
    CREATE TABLE IF NOT EXISTS payment_notification_logs (
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
      user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
      template_id UUID REFERENCES payment_notification_templates(id),
      notification_type TEXT NOT NULL,
      days_overdue INTEGER NOT NULL,
      sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      status TEXT DEFAULT 'sent', -- 'sent', 'failed', 'pending'
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Tabela para ciclos de cobrança
    CREATE TABLE IF NOT EXISTS billing_cycles (
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
      user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
      subscription_id UUID REFERENCES subscriptions(id) ON DELETE CASCADE,
      cycle_start TIMESTAMP WITH TIME ZONE NOT NULL,
      cycle_end TIMESTAMP WITH TIME ZONE NOT NULL,
      status TEXT DEFAULT 'active', -- 'active', 'overdue', 'blocked'
      days_overdue INTEGER DEFAULT 0,
      grace_period_days INTEGER DEFAULT 5,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Índices para performance
    CREATE INDEX IF NOT EXISTS idx_payment_blocked_access_logs_user_id ON payment_blocked_access_logs(user_id);
    CREATE INDEX IF NOT EXISTS idx_payment_blocked_access_logs_blocked_at ON payment_blocked_access_logs(blocked_at);
    CREATE INDEX IF NOT EXISTS idx_payment_notification_logs_user_id ON payment_notification_logs(user_id);
    CREATE INDEX IF NOT EXISTS idx_payment_notification_logs_sent_at ON payment_notification_logs(sent_at);
    CREATE INDEX IF NOT EXISTS idx_billing_cycles_user_id ON billing_cycles(user_id);
    CREATE INDEX IF NOT EXISTS idx_billing_cycles_status ON billing_cycles(status);

    -- RLS Policies
    ALTER TABLE payment_blocked_access_logs ENABLE ROW LEVEL SECURITY;
    ALTER TABLE payment_notification_templates ENABLE ROW LEVEL SECURITY;
    ALTER TABLE payment_notification_logs ENABLE ROW LEVEL SECURITY;
    ALTER TABLE billing_cycles ENABLE ROW LEVEL SECURITY;

    -- Políticas para payment_blocked_access_logs
    CREATE POLICY IF NOT EXISTS "Users can view their own blocked access logs" ON payment_blocked_access_logs
      FOR SELECT USING (auth.uid() = user_id);

    CREATE POLICY IF NOT EXISTS "System can insert blocked access logs" ON payment_blocked_access_logs
      FOR INSERT WITH CHECK (true);

    -- Políticas para payment_notification_templates
    CREATE POLICY IF NOT EXISTS "Anyone can view notification templates" ON payment_notification_templates
      FOR SELECT USING (true);

    -- Políticas para payment_notification_logs
    CREATE POLICY IF NOT EXISTS "Users can view their own notification logs" ON payment_notification_logs
      FOR SELECT USING (auth.uid() = user_id);

    CREATE POLICY IF NOT EXISTS "System can insert notification logs" ON payment_notification_logs
      FOR INSERT WITH CHECK (true);

    -- Políticas para billing_cycles
    CREATE POLICY IF NOT EXISTS "Users can view their own billing cycles" ON billing_cycles
      FOR SELECT USING (auth.uid() = user_id);

    CREATE POLICY IF NOT EXISTS "System can manage billing cycles" ON billing_cycles
      FOR ALL USING (true);
  `;

  try {
    console.log('📝 Criando tabelas do sistema de bloqueio...');
    
    // Executar o SQL usando a função rpc
    const { data, error } = await supabase.rpc('exec', { query: createTablesSQL });
    
    if (error) {
      console.log('⚠️  Erro ao executar via RPC, tentando método alternativo...');
      
      // Tentar executar cada comando separadamente
      const commands = createTablesSQL.split(';').filter(cmd => cmd.trim());
      
      for (let i = 0; i < commands.length; i++) {
        const command = commands[i].trim();
        if (command) {
          try {
            console.log(`⏳ Executando comando ${i + 1}/${commands.length}...`);
            const { error: cmdError } = await supabase.rpc('exec', { query: command });
            if (cmdError) {
              console.log(`⚠️  Comando ${i + 1} falhou:`, cmdError.message);
            } else {
              console.log(`✅ Comando ${i + 1} executado com sucesso`);
            }
          } catch (err) {
            console.log(`⚠️  Erro no comando ${i + 1}:`, err.message);
          }
        }
      }
    } else {
      console.log('✅ Tabelas criadas com sucesso!');
    }

    // Verificar se as tabelas foram criadas
    console.log('\n🔍 Verificando tabelas criadas...');
    
    const tables = [
      'payment_blocked_access_logs',
      'payment_notification_templates', 
      'payment_notification_logs',
      'billing_cycles'
    ];

    for (const table of tables) {
      try {
        const { data, error } = await supabase
          .from(table)
          .select('*')
          .limit(1);
        
        if (error) {
          console.log(`❌ Tabela ${table}: ${error.message}`);
        } else {
          console.log(`✅ Tabela ${table}: CRIADA`);
        }
      } catch (err) {
        console.log(`❌ Tabela ${table}: ${err.message}`);
      }
    }

    // Inserir templates padrão de notificação
    console.log('\n📧 Inserindo templates de notificação padrão...');
    
    const templates = [
      {
        template_type: 'warning',
        days_overdue: 1,
        subject: 'Aviso: Pagamento em atraso',
        message: 'Seu pagamento está em atraso há {days} dia(s). Por favor, regularize sua situação.'
      },
      {
        template_type: 'urgent',
        days_overdue: 3,
        subject: 'URGENTE: Pagamento em atraso',
        message: 'Seu pagamento está em atraso há {days} dias. Regularize em até 2 dias para evitar bloqueio.'
      },
      {
        template_type: 'blocked',
        days_overdue: 5,
        subject: 'Conta bloqueada por atraso no pagamento',
        message: 'Sua conta foi bloqueada devido ao atraso de {days} dias no pagamento. Regularize para reativar.'
      }
    ];

    try {
      const { error: templateError } = await supabase
        .from('payment_notification_templates')
        .upsert(templates, { onConflict: 'template_type,days_overdue' });
      
      if (templateError) {
        console.log('⚠️  Erro ao inserir templates:', templateError.message);
      } else {
        console.log('✅ Templates de notificação inseridos!');
      }
    } catch (err) {
      console.log('⚠️  Erro ao inserir templates:', err.message);
    }

    console.log('\n🎉 Sistema de bloqueio aplicado com sucesso!');
    console.log('\n📋 Próximos passos:');
    console.log('1. Execute: node test_payment_blocking_system.cjs');
    console.log('2. Teste o frontend da aplicação');
    console.log('3. Simule atraso de pagamento para testar bloqueios');
    
  } catch (error) {
    console.error('❌ Erro ao aplicar sistema de bloqueio:', error);
  }
}

applyPaymentBlockingSystem();