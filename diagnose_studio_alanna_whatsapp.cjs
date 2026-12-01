const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function diagnoseStudioAlannaWhatsApp() {
  console.log('🔍 Diagnosticando WhatsApp para Studio Alanna Sampaio...');

  try {
    // 1. Primeiro, encontrar o profissional pelo slug
    console.log('1️⃣ Buscando profissional pelo slug "StudioAlannaSampaio"...');
    const { data: professional, error: profError } = await supabase
      .from('professionals')
      .select('*')
      .eq('slug', 'StudioAlannaSampaio')
      .maybeSingle();

    if (profError) {
      console.log('❌ Erro ao buscar profissional:', profError.message);
      return;
    }

    if (!professional) {
      console.log('❌ Profissional não encontrado com slug "StudioAlannaSampaio"');
      
      // Tentar buscar por slug similar
      const { data: similarProfs, error: similarError } = await supabase
        .from('professionals')
        .select('id, name, slug')
        .ilike('slug', '%alanna%');

      if (!similarError && similarProfs && similarProfs.length > 0) {
        console.log('🔍 Profissionais similares encontrados:');
        similarProfs.forEach(prof => {
          console.log(`   - ${prof.name}: ${prof.slug} (ID: ${prof.id})`);
        });
      }
      return;
    }

    console.log('✅ Profissional encontrado:');
    console.log(`   ID: ${professional.id}`);
    console.log(`   Nome: ${professional.name}`);
    console.log(`   Slug: ${professional.slug}`);
    console.log(`   User ID: ${professional.user_id}`);

    const professionalId = professional.id;

    // 2. Verificar conexão WhatsApp
    console.log('\n2️⃣ Verificando conexão WhatsApp...');
    const { data: connections, error: connError } = await supabase
      .from('whatsapp_connection')
      .select('*')
      .eq('professional_id', professionalId);

    if (connError) {
      console.log('❌ Erro ao buscar conexões:', connError.message);
    } else if (!connections || connections.length === 0) {
      console.log('❌ Nenhuma conexão WhatsApp encontrada');
    } else {
      console.log(`✅ ${connections.length} conexão(ões) encontrada(s):`);
      connections.forEach((conn, index) => {
        console.log(`   ${index + 1}. Instance: ${conn.instance_name}`);
        console.log(`      Status: ${conn.status}`);
        console.log(`      QR Code: ${conn.qr_code ? 'Presente' : 'Ausente'}`);
        console.log(`      Criado: ${conn.created_at}`);
        console.log(`      Atualizado: ${conn.updated_at}`);
      });
    }

    // 3. Verificar configuração WhatsApp
    console.log('\n3️⃣ Verificando configuração WhatsApp...');
    const { data: config, error: configError } = await supabase
      .from('whatsapp_configs')
      .select('*')
      .eq('professional_id', professionalId)
      .maybeSingle();

    if (configError) {
      console.log('❌ Erro ao buscar configuração:', configError.message);
    } else if (!config) {
      console.log('❌ Nenhuma configuração WhatsApp encontrada');
    } else {
      console.log('✅ Configuração WhatsApp encontrada:');
      console.log(`   ID: ${config.id}`);
      console.log(`   Confirmação habilitada: ${config.confirmation_enabled}`);
      console.log(`   Ativo: ${config.is_active}`);
      console.log(`   Criado: ${config.created_at}`);
    }

    // 4. Verificar se há políticas RLS que podem estar bloqueando
    console.log('\n4️⃣ Testando acesso público às tabelas...');
    
    // Testar com cliente anônimo (como a página pública faria)
    const anonSupabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_ANON_KEY
    );

    // Testar acesso à tabela professionals
    const { data: anonProf, error: anonProfError } = await anonSupabase
      .from('professionals')
      .select('id, name, slug')
      .eq('slug', 'StudioAlannaSampaio')
      .maybeSingle();

    if (anonProfError) {
      console.log('❌ Acesso anônimo a professionals falhou:', anonProfError.message);
    } else {
      console.log('✅ Acesso anônimo a professionals funcionando');
    }

    // Testar acesso à tabela whatsapp_connection
    const { data: anonConn, error: anonConnError } = await anonSupabase
      .from('whatsapp_connection')
      .select('status')
      .eq('professional_id', professionalId);

    if (anonConnError) {
      console.log('❌ Acesso anônimo a whatsapp_connection falhou:', anonConnError.message);
      console.log('🔍 Isso pode explicar por que a página pública não vê o WhatsApp configurado');
    } else {
      console.log('✅ Acesso anônimo a whatsapp_connection funcionando');
    }

    // Testar acesso à tabela whatsapp_configs
    const { data: anonConfig, error: anonConfigError } = await anonSupabase
      .from('whatsapp_configs')
      .select('confirmation_enabled, is_active')
      .eq('professional_id', professionalId);

    if (anonConfigError) {
      console.log('❌ Acesso anônimo a whatsapp_configs falhou:', anonConfigError.message);
    } else {
      console.log('✅ Acesso anônimo a whatsapp_configs funcionando');
    }

    // 5. Verificar logs de atividade recente
    console.log('\n5️⃣ Verificando atividade recente...');
    const { data: recentLogs, error: logsError } = await supabase
      .from('automation_logs')
      .select('id, event_type, created_at')
      .eq('professional_id', professionalId)
      .order('created_at', { ascending: false })
      .limit(5);

    if (!logsError && recentLogs && recentLogs.length > 0) {
      console.log(`📊 Últimas ${recentLogs.length} atividades:`);
      recentLogs.forEach(log => {
        console.log(`   - ${log.event_type} em ${new Date(log.created_at).toLocaleString('pt-BR')}`);
      });
    } else {
      console.log('📊 Nenhuma atividade recente encontrada');
    }

    // 6. Resumo e diagnóstico
    console.log('\n📋 DIAGNÓSTICO:');
    console.log('='.repeat(60));

    const hasConnection = connections && connections.length > 0;
    const hasConfig = config !== null;
    const connectionActive = connections && connections.some(c => 
      c.status === 'connected' || c.status === 'qr_code' || c.qr_code
    );

    console.log(`👤 Profissional: ${professional.name} (${professional.slug})`);
    console.log(`📱 Conexão WhatsApp: ${hasConnection ? '✅ Existe' : '❌ Não existe'}`);
    console.log(`⚙️ Configuração WhatsApp: ${hasConfig ? '✅ Existe' : '❌ Não existe'}`);
    console.log(`🔗 Conexão ativa: ${connectionActive ? '✅ Sim' : '❌ Não'}`);

    if (hasConnection && hasConfig) {
      console.log('\n🎯 POSSÍVEIS CAUSAS DO PROBLEMA:');
      console.log('1. Políticas RLS bloqueando acesso público às tabelas WhatsApp');
      console.log('2. Lógica do frontend não encontrando a configuração correta');
      console.log('3. Cache do navegador ou CDN');
      console.log('4. Status da conexão não sendo considerado "ativo" pelo frontend');
    } else {
      console.log('\n❌ PROBLEMA IDENTIFICADO:');
      if (!hasConnection) console.log('- Falta conexão WhatsApp na tabela whatsapp_connection');
      if (!hasConfig) console.log('- Falta configuração na tabela whatsapp_configs');
    }

    console.log('\n🔧 PRÓXIMOS PASSOS:');
    if (anonConnError || anonConfigError) {
      console.log('1. Corrigir políticas RLS para permitir acesso público às tabelas WhatsApp');
    }
    console.log('2. Verificar lógica do componente PublicBooking');
    console.log('3. Testar a página pública após correções');

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

diagnoseStudioAlannaWhatsApp();