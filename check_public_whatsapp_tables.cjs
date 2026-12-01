const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const anonSupabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

async function checkPublicWhatsAppTables() {
  console.log('🔍 Verificando tabelas públicas do WhatsApp...');

  const professionalId = '9aadf839-fbc8-4805-8774-5df8a007e9b7'; // Alanna Sampaio

  try {
    // 1. Verificar se existe tabela public_whatsapp_connections
    console.log('1️⃣ Verificando tabela public_whatsapp_connections...');
    
    const { data: publicConnections, error: publicError } = await supabase
      .from('public_whatsapp_connections')
      .select('*')
      .eq('professional_id', professionalId);

    if (publicError) {
      console.log('❌ Erro ao acessar public_whatsapp_connections:', publicError.message);
    } else {
      console.log(`✅ Tabela public_whatsapp_connections encontrada com ${publicConnections?.length || 0} registros`);
      if (publicConnections && publicConnections.length > 0) {
        publicConnections.forEach((conn, index) => {
          console.log(`   ${index + 1}. Status: ${conn.status}`);
          console.log(`      Professional ID: ${conn.professional_id}`);
          console.log(`      Atualizado: ${conn.updated_at}`);
        });
      }
    }

    // 2. Verificar outras possíveis tabelas públicas
    console.log('\n2️⃣ Verificando outras tabelas públicas relacionadas ao WhatsApp...');
    
    const possibleTables = [
      'public_whatsapp_configs',
      'whatsapp_public_status',
      'public_whatsapp_status',
      'whatsapp_connection_public'
    ];

    for (const tableName of possibleTables) {
      const { data: tableData, error: tableError } = await supabase
        .from(tableName)
        .select('*')
        .eq('professional_id', professionalId)
        .limit(1);

      if (tableError) {
        console.log(`❌ ${tableName}: ${tableError.message}`);
      } else {
        console.log(`✅ ${tableName}: ${tableData?.length || 0} registros encontrados`);
      }
    }

    // 3. Verificar acesso anônimo às tabelas principais
    console.log('\n3️⃣ Testando acesso anônimo às tabelas principais...');
    
    // Testar whatsapp_connection
    const { data: anonConn, error: anonConnError } = await anonSupabase
      .from('whatsapp_connection')
      .select('status, professional_id')
      .eq('professional_id', professionalId);

    if (anonConnError) {
      console.log('❌ Acesso anônimo a whatsapp_connection:', anonConnError.message);
    } else {
      console.log(`✅ Acesso anônimo a whatsapp_connection: ${anonConn?.length || 0} registros`);
    }

    // Testar whatsapp_configs
    const { data: anonConfig, error: anonConfigError } = await anonSupabase
      .from('whatsapp_configs')
      .select('confirmation_enabled, is_active, professional_id')
      .eq('professional_id', professionalId);

    if (anonConfigError) {
      console.log('❌ Acesso anônimo a whatsapp_configs:', anonConfigError.message);
    } else {
      console.log(`✅ Acesso anônimo a whatsapp_configs: ${anonConfig?.length || 0} registros`);
    }

    // 4. Listar todas as tabelas relacionadas ao WhatsApp
    console.log('\n4️⃣ Listando tabelas relacionadas ao WhatsApp...');
    
    // Buscar tabelas manualmente
    const whatsappTables = [
      'whatsapp_connection',
      'whatsapp_configs',
      'public_whatsapp_connections',
      'whatsapp_logs'
    ];

    for (const tableName of whatsappTables) {
      const { data: tableData, error: tableError } = await supabase
        .from(tableName)
        .select('*')
        .limit(1);

      if (tableError) {
        console.log(`❌ ${tableName}: Não existe ou sem acesso`);
      } else {
        console.log(`✅ ${tableName}: Existe e acessível`);
      }
    }

    // 5. Verificar dados específicos da Alanna
    console.log('\n5️⃣ Verificando dados específicos da Alanna...');
    
    // Dados com service role
    const { data: serviceConn, error: serviceError } = await supabase
      .from('whatsapp_connection')
      .select('*')
      .eq('professional_id', professionalId);

    if (!serviceError && serviceConn && serviceConn.length > 0) {
      console.log('📱 Conexão WhatsApp (service role):');
      serviceConn.forEach(conn => {
        console.log(`   Status: ${conn.status}`);
        console.log(`   Instance: ${conn.instance_name}`);
        console.log(`   QR Code: ${conn.qr_code ? 'Presente' : 'Ausente'}`);
      });
    }

    // Dados com acesso anônimo
    const { data: anonConnData, error: anonConnDataError } = await anonSupabase
      .from('whatsapp_connection')
      .select('status, instance_name')
      .eq('professional_id', professionalId);

    if (!anonConnDataError && anonConnData && anonConnData.length > 0) {
      console.log('📱 Conexão WhatsApp (acesso anônimo):');
      anonConnData.forEach(conn => {
        console.log(`   Status: ${conn.status}`);
        console.log(`   Instance: ${conn.instance_name}`);
      });
    } else if (anonConnDataError) {
      console.log('❌ Acesso anônimo bloqueado:', anonConnDataError.message);
    }

    // 6. Diagnóstico final
    console.log('\n📋 DIAGNÓSTICO:');
    console.log('='.repeat(50));

    const hasServiceAccess = serviceConn && serviceConn.length > 0;
    const hasAnonAccess = anonConnData && anonConnData.length > 0;

    console.log(`👤 Profissional: Alanna Sampaio`);
    console.log(`🔑 Acesso service role: ${hasServiceAccess ? '✅ OK' : '❌ Falha'}`);
    console.log(`🌐 Acesso anônimo: ${hasAnonAccess ? '✅ OK' : '❌ Falha'}`);

    if (hasServiceAccess && !hasAnonAccess) {
      console.log('\n🎯 PROBLEMA IDENTIFICADO:');
      console.log('- A página pública não consegue acessar whatsapp_connection');
      console.log('- Políticas RLS podem estar bloqueando acesso anônimo');
      console.log('- Pode não existir tabela pública específica');
    }

    console.log('\n🔧 PRÓXIMOS PASSOS:');
    console.log('1. Verificar políticas RLS em whatsapp_connection');
    console.log('2. Criar tabela public_whatsapp_connections se necessário');
    console.log('3. Implementar sincronização automática');
    console.log('4. Verificar código do componente PublicBooking');

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

checkPublicWhatsAppTables();