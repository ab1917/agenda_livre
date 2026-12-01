#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function applySchemaFix() {
  console.log('🔧 Verificando schema WhatsApp e gerando instruções SQL...\n');

  try {
    // 1. Verificar se coluna webhook_url existe
    console.log('📝 Verificando coluna webhook_url...');
    const { data: configSample } = await supabase
      .from('whatsapp_configs')
      .select('*')
      .limit(1);
    
    let needsWebhookUrl = false;
    if (configSample && configSample.length > 0) {
      const hasWebhookUrl = Object.keys(configSample[0]).includes('webhook_url');
      if (hasWebhookUrl) {
        console.log('✅ Coluna webhook_url já existe');
      } else {
        console.log('⚠️  Coluna webhook_url precisa ser adicionada');
        needsWebhookUrl = true;
      }
    }

    // 2. Verificar estrutura da automation_logs
    console.log('\n📝 Verificando estrutura da automation_logs...');
    const { data: logsData, error: logsError } = await supabase
      .from('automation_logs')
      .select('*')
      .limit(1);

    let needsLogsRecreation = false;
    if (logsError) {
      console.log('⚠️  Tabela automation_logs precisa ser criada');
      needsLogsRecreation = true;
    } else if (!logsData || logsData.length === 0) {
      console.log('✅ Tabela automation_logs existe mas está vazia');
    } else {
      const columns = Object.keys(logsData[0]);
      const expectedColumns = ['id', 'instance_name', 'professional_id', 'event_type', 'status'];
      const hasRequiredColumns = expectedColumns.every(col => columns.includes(col));
      
      if (hasRequiredColumns) {
        console.log('✅ Tabela automation_logs tem estrutura adequada');
      } else {
        console.log('⚠️  Tabela automation_logs precisa de ajustes na estrutura');
        needsLogsRecreation = true;
      }
    }

    // 3. Verificar RLS
    console.log('\n🔒 Verificando Row Level Security...');
    const anonSupabase = createClient(
      process.env.VITE_SUPABASE_URL,
      process.env.VITE_SUPABASE_ANON_KEY
    );

    const tables = ['whatsapp_connection', 'whatsapp_configs', 'automation_logs'];
    const needsRLS = [];

    for (const tableName of tables) {
      const { data, error } = await anonSupabase
        .from(tableName)
        .select('*')
        .limit(1);

      if (error && error.code === 'PGRST301') {
        console.log(`   ✅ RLS ativo em ${tableName}`);
      } else if (error) {
        console.log(`   ⚠️  RLS status desconhecido em ${tableName}`);
        needsRLS.push(tableName);
      } else {
        console.log(`   ❌ RLS não ativo em ${tableName}`);
        needsRLS.push(tableName);
      }
    }

    // 4. Gerar SQL para correções necessárias
    console.log('\n📋 Gerando SQL para correções necessárias...\n');
    
    let sqlCommands = [];

    if (needsWebhookUrl) {
      sqlCommands.push('-- Adicionar coluna webhook_url');
      sqlCommands.push('ALTER TABLE whatsapp_configs ADD COLUMN IF NOT EXISTS webhook_url TEXT;');
      sqlCommands.push('');
    }

    if (needsLogsRecreation) {
      sqlCommands.push('-- Recriar tabela automation_logs com estrutura correta');
      sqlCommands.push('DROP TABLE IF EXISTS automation_logs CASCADE;');
      sqlCommands.push(`CREATE TABLE automation_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    instance_name TEXT NOT NULL,
    professional_id UUID NOT NULL,
    appointment_id UUID,
    event_type TEXT NOT NULL CHECK (event_type IN ('confirmation', 'reminder', 'response', 'connection')),
    status TEXT NOT NULL CHECK (status IN ('sent', 'failed', 'scheduled', 'cancelled')),
    phone_number TEXT,
    message_content TEXT,
    message_id TEXT,
    error_message TEXT,
    event_data JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);`);
      sqlCommands.push('');
    }

    if (needsRLS.length > 0) {
      sqlCommands.push('-- Habilitar Row Level Security');
      needsRLS.forEach(table => {
        sqlCommands.push(`ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY;`);
      });
      sqlCommands.push('');

      sqlCommands.push('-- Criar políticas RLS para whatsapp_connection');
      sqlCommands.push(`DROP POLICY IF EXISTS "Users can view own whatsapp connections" ON whatsapp_connection;
CREATE POLICY "Users can view own whatsapp connections" ON whatsapp_connection
    FOR SELECT USING (
        professional_id IN (
            SELECT id FROM professionals WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can insert own whatsapp connections" ON whatsapp_connection;
CREATE POLICY "Users can insert own whatsapp connections" ON whatsapp_connection
    FOR INSERT WITH CHECK (
        professional_id IN (
            SELECT id FROM professionals WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can update own whatsapp connections" ON whatsapp_connection;
CREATE POLICY "Users can update own whatsapp connections" ON whatsapp_connection
    FOR UPDATE USING (
        professional_id IN (
            SELECT id FROM professionals WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Service role can manage all whatsapp connections" ON whatsapp_connection;
CREATE POLICY "Service role can manage all whatsapp connections" ON whatsapp_connection
    FOR ALL USING (auth.role() = 'service_role');`);
      sqlCommands.push('');

      sqlCommands.push('-- Criar políticas RLS para whatsapp_configs');
      sqlCommands.push(`DROP POLICY IF EXISTS "Users can view own whatsapp configs" ON whatsapp_configs;
CREATE POLICY "Users can view own whatsapp configs" ON whatsapp_configs
    FOR SELECT USING (
        professional_id IN (
            SELECT id FROM professionals WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can insert own whatsapp configs" ON whatsapp_configs;
CREATE POLICY "Users can insert own whatsapp configs" ON whatsapp_configs
    FOR INSERT WITH CHECK (
        professional_id IN (
            SELECT id FROM professionals WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can update own whatsapp configs" ON whatsapp_configs;
CREATE POLICY "Users can update own whatsapp configs" ON whatsapp_configs
    FOR UPDATE USING (
        professional_id IN (
            SELECT id FROM professionals WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Service role can manage all whatsapp configs" ON whatsapp_configs;
CREATE POLICY "Service role can manage all whatsapp configs" ON whatsapp_configs
    FOR ALL USING (auth.role() = 'service_role');`);
      sqlCommands.push('');

      sqlCommands.push('-- Criar políticas RLS para automation_logs');
      sqlCommands.push(`DROP POLICY IF EXISTS "Users can view own automation logs" ON automation_logs;
CREATE POLICY "Users can view own automation logs" ON automation_logs
    FOR SELECT USING (
        professional_id IN (
            SELECT id FROM professionals WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Service role can manage all automation logs" ON automation_logs;
CREATE POLICY "Service role can manage all automation logs" ON automation_logs
    FOR ALL USING (auth.role() = 'service_role');`);
      sqlCommands.push('');
    }

    // Sempre adicionar índices e triggers
    sqlCommands.push('-- Criar índices de performance');
    sqlCommands.push(`CREATE INDEX IF NOT EXISTS idx_whatsapp_connection_professional_id ON whatsapp_connection(professional_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_connection_instance_name ON whatsapp_connection(instance_name);
CREATE INDEX IF NOT EXISTS idx_whatsapp_connection_status ON whatsapp_connection(status);
CREATE INDEX IF NOT EXISTS idx_whatsapp_configs_professional_id ON whatsapp_configs(professional_id);
CREATE INDEX IF NOT EXISTS idx_automation_logs_professional_id ON automation_logs(professional_id);
CREATE INDEX IF NOT EXISTS idx_automation_logs_created_at ON automation_logs(created_at);`);
    sqlCommands.push('');

    sqlCommands.push('-- Criar função e triggers para updated_at');
    sqlCommands.push(`CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_whatsapp_connection_updated_at ON whatsapp_connection;
CREATE TRIGGER update_whatsapp_connection_updated_at
    BEFORE UPDATE ON whatsapp_connection
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_whatsapp_configs_updated_at ON whatsapp_configs;
CREATE TRIGGER update_whatsapp_configs_updated_at
    BEFORE UPDATE ON whatsapp_configs
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();`);

    // Salvar SQL em arquivo
    const sqlContent = sqlCommands.join('\n');
    fs.writeFileSync('whatsapp_schema_fixes.sql', sqlContent);
    
    console.log('📄 SQL gerado e salvo em: whatsapp_schema_fixes.sql');
    console.log('\n🔧 Para aplicar as correções:');
    console.log('1. Abra o Supabase Dashboard');
    console.log('2. Vá para SQL Editor');
    console.log('3. Cole e execute o conteúdo do arquivo whatsapp_schema_fixes.sql');
    
    if (sqlCommands.length > 5) {
      console.log('\n⚠️  Correções necessárias encontradas!');
    } else {
      console.log('\n✅ Schema está em boa forma, apenas otimizações serão aplicadas');
    }

  } catch (error) {
    console.error('❌ Erro ao verificar schema:', error.message);
  }
}

if (require.main === module) {
  applySchemaFix().catch(console.error);
}

module.exports = { applySchemaFix };