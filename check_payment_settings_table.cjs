require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase
const supabaseUrl = process.env.SUPABASE_URL || 'https://dxurcwpunwrzispdckdh.supabase.co';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseServiceKey) {
  console.error('SUPABASE_SERVICE_ROLE_KEY é obrigatório');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkPaymentSettingsTable() {
  try {
    console.log('🔍 Verificando estrutura da tabela payment_settings...');
    
    // Tentar buscar um registro para ver os campos disponíveis
    const { data, error } = await supabase
      .from('payment_settings')
      .select('*')
      .limit(1);
    
    if (error) {
      console.error('❌ Erro ao acessar payment_settings:', error);
      
      if (error.code === 'PGRST106') {
        console.log('\n📋 A tabela payment_settings não existe!');
        console.log('\n🔧 Executando script para criar a tabela...');
        
        // Criar a tabela payment_settings
        const { error: createError } = await supabase.rpc('exec_sql', {
          sql: `
            CREATE TABLE IF NOT EXISTS payment_settings (
              id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
              professional_id UUID NOT NULL REFERENCES professionals(id) ON DELETE CASCADE,
              provider TEXT NOT NULL CHECK (provider IN ('pagbank', 'mercadopago', 'pix')),
              access_token TEXT,
              public_key TEXT,
              webhook_url TEXT,
              accepts_credit_card BOOLEAN DEFAULT true,
              accepts_pix BOOLEAN DEFAULT true,
              accepts_boleto BOOLEAN DEFAULT false,
              max_installments INTEGER DEFAULT 12,
              is_active BOOLEAN DEFAULT false,
              created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
              updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );
            
            -- Criar índices
            CREATE INDEX IF NOT EXISTS idx_payment_settings_professional_id ON payment_settings(professional_id);
            CREATE INDEX IF NOT EXISTS idx_payment_settings_provider ON payment_settings(provider);
            CREATE INDEX IF NOT EXISTS idx_payment_settings_active ON payment_settings(is_active);
            
            -- Habilitar RLS
            ALTER TABLE payment_settings ENABLE ROW LEVEL SECURITY;
            
            -- Políticas RLS
            DROP POLICY IF EXISTS "Users can view their own payment settings" ON payment_settings;
            DROP POLICY IF EXISTS "Users can insert their own payment settings" ON payment_settings;
            DROP POLICY IF EXISTS "Users can update their own payment settings" ON payment_settings;
            DROP POLICY IF EXISTS "Users can delete their own payment settings" ON payment_settings;
            
            CREATE POLICY "Users can view their own payment settings" ON payment_settings
                FOR SELECT USING (
                    professional_id IN (
                        SELECT id FROM professionals WHERE user_id = auth.uid()
                    )
                );
                
            CREATE POLICY "Users can insert their own payment settings" ON payment_settings
                FOR INSERT WITH CHECK (
                    professional_id IN (
                        SELECT id FROM professionals WHERE user_id = auth.uid()
                    )
                );
                
            CREATE POLICY "Users can update their own payment settings" ON payment_settings
                FOR UPDATE USING (
                    professional_id IN (
                        SELECT id FROM professionals WHERE user_id = auth.uid()
                    )
                );
                
            CREATE POLICY "Users can delete their own payment settings" ON payment_settings
                FOR DELETE USING (
                    professional_id IN (
                        SELECT id FROM professionals WHERE user_id = auth.uid()
                    )
                );
          `
        });
        
        if (createError) {
          console.error('❌ Erro ao criar tabela:', createError);
        } else {
          console.log('✅ Tabela payment_settings criada com sucesso!');
        }
        
        return;
      }
      
      return;
    }
    
    if (data && data.length > 0) {
      console.log('✅ Tabela payment_settings existe e tem dados!');
      console.log('\n📋 Campos disponíveis:');
      Object.keys(data[0]).forEach(field => {
        console.log(`  - ${field}`);
      });
      console.log('\n📊 Exemplo de registro:');
      console.log(JSON.stringify(data[0], null, 2));
    } else {
      console.log('✅ Tabela payment_settings existe mas está vazia.');
      console.log('\n🔍 Verificando estrutura da tabela...');
      
      // Tentar inserir um registro de teste para ver a estrutura
      const { error: insertError } = await supabase
        .from('payment_settings')
        .insert({
          professional_id: '00000000-0000-0000-0000-000000000000', // UUID fictício
          provider: 'pagbank',
          is_active: false
        });
      
      if (insertError) {
        console.log('📋 Estrutura da tabela baseada no erro:');
        console.log(insertError.message);
      }
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

checkPaymentSettingsTable();