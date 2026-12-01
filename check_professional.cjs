/**
 * Script para verificar informações do profissional com ID específico
 */

const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase
const supabaseUrl = 'https://oujlbmfqsgwsxddgualz.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18';

const supabase = createClient(supabaseUrl, supabaseKey);

// ID do profissional para verificar (ID real do profissional, não user_id)
const PROFESSIONAL_ID = '87aebc36-62b9-4481-bb3b-4b997b8149b2';
// User ID correspondente: 612985af-b040-4c72-8d78-ccbe038973b1

async function checkProfessional() {
  console.log('🔍 Verificando informações do profissional...');
  console.log(`📋 ID: ${PROFESSIONAL_ID}`);
  console.log('=' .repeat(60));

  try {
    // 1. Buscar dados do profissional
    console.log('\n1️⃣ Buscando dados na tabela professionals...');
    const { data: professionalData, error: professionalError } = await supabase
      .from('professionals')
      .select('*')
      .eq('id', PROFESSIONAL_ID)
      .single();

    if (professionalError) {
      if (professionalError.code === 'PGRST116') {
        console.log('❌ Profissional não encontrado com este ID');
      } else {
        console.error('❌ Erro ao buscar profissional:', professionalError);
      }
    } else if (professionalData) {
      console.log('✅ Profissional encontrado:');
      console.log(`   ID: ${professionalData.id}`);
      console.log(`   User ID: ${professionalData.user_id}`);
      console.log(`   Nome: ${professionalData.name}`);
      console.log(`   Slug: ${professionalData.slug}`);
      console.log(`   Email: ${professionalData.email || 'Não informado'}`);
      console.log(`   Telefone: ${professionalData.phone || 'Não informado'}`);
      console.log(`   Bio: ${professionalData.bio || 'Não informado'}`);
      console.log(`   Plano: ${professionalData.plan || 'Não definido'}`);
      console.log(`   Plano expira em: ${professionalData.plan_expires_at || 'Não definido'}`);
      console.log(`   Avatar URL: ${professionalData.avatar_url || 'Não informado'}`);
      console.log(`   Ativo: ${professionalData.is_active ? 'Sim' : 'Não'}`);
      console.log(`   Criado em: ${professionalData.created_at}`);
      console.log(`   Atualizado em: ${professionalData.updated_at}`);

      // 2. Buscar serviços do profissional
      console.log('\n2️⃣ Buscando serviços do profissional...');
      const { data: servicesData, error: servicesError } = await supabase
        .from('services')
        .select('*')
        .eq('professional_id', PROFESSIONAL_ID)
        .order('created_at', { ascending: false });

      if (servicesError) {
        console.error('❌ Erro ao buscar serviços:', servicesError);
      } else if (servicesData && servicesData.length > 0) {
        console.log(`✅ ${servicesData.length} serviço(s) encontrado(s):`);
        servicesData.forEach((service, index) => {
          console.log(`   Serviço ${index + 1}:`);
          console.log(`     ID: ${service.id}`);
          console.log(`     Nome: ${service.name}`);
          console.log(`     Descrição: ${service.description || 'Não informado'}`);
          console.log(`     Preço: R$ ${service.price}`);
          console.log(`     Duração: ${service.duration} minutos`);
          console.log(`     Ativo: ${service.is_active ? 'Sim' : 'Não'}`);
          console.log(`     Criado em: ${service.created_at}`);
          console.log('');
        });
      } else {
        console.log('⚠️ Nenhum serviço encontrado para este profissional');
      }

      // 3. Buscar agendamentos do profissional
      console.log('\n3️⃣ Buscando agendamentos do profissional...');
      const { data: bookingsData, error: bookingsError } = await supabase
        .from('bookings')
        .select('*')
        .eq('professional_id', PROFESSIONAL_ID)
        .order('created_at', { ascending: false })
        .limit(10);

      if (bookingsError) {
        console.error('❌ Erro ao buscar agendamentos:', bookingsError);
      } else if (bookingsData && bookingsData.length > 0) {
        console.log(`✅ ${bookingsData.length} agendamento(s) recente(s) encontrado(s):`);
        bookingsData.forEach((booking, index) => {
          console.log(`   Agendamento ${index + 1}:`);
          console.log(`     ID: ${booking.id}`);
          console.log(`     Cliente: ${booking.client_name}`);
          console.log(`     Email: ${booking.client_email}`);
          console.log(`     Telefone: ${booking.client_phone || 'Não informado'}`);
          console.log(`     Data/Hora: ${booking.booking_date} ${booking.booking_time}`);
          console.log(`     Status: ${booking.status}`);
          console.log(`     Criado em: ${booking.created_at}`);
          console.log('');
        });
      } else {
        console.log('⚠️ Nenhum agendamento encontrado para este profissional');
      }

      // 4. Se temos user_id, buscar dados de assinatura
      if (professionalData.user_id) {
        console.log('\n4️⃣ Buscando dados de assinatura...');
        const { data: subscriptionData, error: subscriptionError } = await supabase
          .from('subscriptions')
          .select(`
            id,
            plan_id,
            stripe_subscription_id,
            stripe_customer_id,
            status,
            current_period_end,
            cancel_at_period_end,
            created_at,
            updated_at,
            plans(id, code, name, price)
          `)
          .eq('user_id', professionalData.user_id)
          .order('created_at', { ascending: false });

        if (subscriptionError) {
          console.error('❌ Erro ao buscar assinaturas:', subscriptionError);
        } else if (subscriptionData && subscriptionData.length > 0) {
          console.log('✅ Assinatura(s) encontrada(s):');
          subscriptionData.forEach((sub, index) => {
            console.log(`   Assinatura ${index + 1}:`);
            console.log(`     ID: ${sub.id}`);
            console.log(`     Status: ${sub.status}`);
            console.log(`     Stripe Subscription ID: ${sub.stripe_subscription_id}`);
            console.log(`     Stripe Customer ID: ${sub.stripe_customer_id}`);
            console.log(`     Período atual termina: ${sub.current_period_end}`);
            console.log(`     Cancelar no final do período: ${sub.cancel_at_period_end}`);
            if (sub.plans) {
              console.log(`     Plano:`);
              console.log(`       Código: ${sub.plans.code}`);
              console.log(`       Nome: ${sub.plans.name}`);
              console.log(`       Preço: R$ ${sub.plans.price}`);
            }
            console.log(`     Criado em: ${sub.created_at}`);
            console.log(`     Atualizado em: ${sub.updated_at}`);
            console.log('');
          });
        } else {
          console.log('⚠️ Nenhuma assinatura encontrada para este usuário');
        }

        // 5. Testar função RPC get_user_plan_limits
        console.log('\n5️⃣ Testando função RPC get_user_plan_limits...');
        const { data: planLimitsData, error: planLimitsError } = await supabase
          .rpc('get_user_plan_limits', { p_user_id: professionalData.user_id });

        if (planLimitsError) {
          console.error('❌ Erro ao chamar get_user_plan_limits:', planLimitsError);
        } else if (planLimitsData) {
          console.log('✅ Limites do plano retornados:');
          console.log(`   Plano: ${planLimitsData.plan_name} (${planLimitsData.plan_code})`);
          console.log(`   Limite de agendamentos: ${planLimitsData.appointments_limit}`);
          console.log(`   Agendamentos usados: ${planLimitsData.appointments_used}`);
          console.log(`   Agendamentos restantes: ${planLimitsData.appointments_remaining || 'Não calculado'}`);
          console.log(`   Limite de WhatsApp: ${planLimitsData.whatsapp_messages_limit}`);
          console.log(`   WhatsApp usados: ${planLimitsData.whatsapp_messages_used}`);
          console.log(`   WhatsApp restantes: ${planLimitsData.whatsapp_messages_remaining || 'Não calculado'}`);
          console.log(`   Período atual termina: ${planLimitsData.current_period_end}`);
          console.log(`   Dias restantes: ${planLimitsData.days_remaining || 'Não calculado'}`);
        } else {
          console.log('⚠️ Função RPC não retornou dados');
        }
      }
    }

    console.log('\n' + '='.repeat(60));
    console.log('🏁 Verificação concluída!');

  } catch (error) {
    console.error('❌ Erro durante a verificação:', error);
  }
}

// Executar verificação
checkProfessional().then(() => {
  console.log('\n🔚 Script finalizado.');
  process.exit(0);
}).catch((error) => {
  console.error('❌ Erro fatal:', error);
  process.exit(1);
});