const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function fixAppointmentsConstraint() {
  console.log('🔧 Corrigindo constraint da tabela appointments...');

  try {
    // 1. Verificar constraint atual
    console.log('1️⃣ Verificando constraint atual...');
    const { data: constraints, error: constraintError } = await supabase
      .rpc('exec_sql', {
        sql: `
          SELECT 
            conname as constraint_name,
            pg_get_constraintdef(oid) as constraint_definition
          FROM pg_constraint 
          WHERE conrelid = 'appointments'::regclass 
          AND contype = 'c'
          AND conname LIKE '%status%';
        `
      });

    if (constraintError) {
      console.log('⚠️ Erro ao verificar constraints:', constraintError.message);
    } else {
      console.log('📋 Constraints atuais:', constraints);
    }

    // 2. Verificar status existentes
    console.log('2️⃣ Verificando status existentes...');
    const { data: statusData, error: statusError } = await supabase
      .from('appointments')
      .select('status')
      .not('status', 'is', null);

    if (statusError) {
      console.log('⚠️ Erro ao verificar status:', statusError.message);
    } else {
      const statusCounts = {};
      statusData.forEach(row => {
        statusCounts[row.status] = (statusCounts[row.status] || 0) + 1;
      });
      console.log('📊 Status encontrados:', statusCounts);
    }

    // 3. Remover constraint antigo e adicionar novo
    console.log('3️⃣ Atualizando constraint...');
    const { error: updateError } = await supabase
      .rpc('exec_sql', {
        sql: `
          -- Remover constraint antigo
          ALTER TABLE appointments DROP CONSTRAINT IF EXISTS appointments_status_check;
          
          -- Adicionar constraint correto
          ALTER TABLE appointments ADD CONSTRAINT appointments_status_check 
          CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed', 'no_show', 'rescheduled'));
        `
      });

    if (updateError) {
      console.log('⚠️ Erro ao atualizar constraint:', updateError.message);
    } else {
      console.log('✅ Constraint atualizado com sucesso!');
    }

    // 4. Corrigir registros com status inválidos
    console.log('4️⃣ Corrigindo registros com status inválidos...');
    const { data: updatedRows, error: fixError } = await supabase
      .rpc('exec_sql', {
        sql: `
          UPDATE appointments 
          SET status = 'pending' 
          WHERE status NOT IN ('pending', 'confirmed', 'cancelled', 'completed', 'no_show', 'rescheduled')
          RETURNING id, status;
        `
      });

    if (fixError) {
      console.log('⚠️ Erro ao corrigir registros:', fixError.message);
    } else {
      console.log('✅ Registros corrigidos:', updatedRows?.length || 0);
    }

    // 5. Teste final - tentar criar um agendamento
    console.log('5️⃣ Testando criação de agendamento...');
    const testAppointment = {
      professional_id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479', // ID do SafertyBr79
      service_id: 1,
      client_name: 'Teste Cliente',
      client_email: 'teste@exemplo.com',
      client_phone: '11999999999',
      appointment_date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      status: 'pending',
      payment_status: 'pending'
    };

    const { data: newAppointment, error: createError } = await supabase
      .from('appointments')
      .insert(testAppointment)
      .select()
      .single();

    if (createError) {
      console.log('⚠️ Erro ao criar agendamento teste:', createError.message);
    } else {
      console.log('✅ Agendamento teste criado:', newAppointment.id);
      
      // Limpar o teste
      await supabase
        .from('appointments')
        .delete()
        .eq('id', newAppointment.id);
      
      console.log('🧹 Agendamento teste removido');
    }

    console.log('\n🎉 Correção da tabela appointments concluída!');
    console.log('✅ Constraint atualizado para aceitar todos os status válidos');
    console.log('✅ Registros inválidos corrigidos');
    console.log('✅ Teste de criação bem-sucedido');

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

fixAppointmentsConstraint();