#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
const https = require('https');
const http = require('http');
const { URL } = require('url');
require('dotenv').config();

// Configurações do Supabase
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Configurações do n8n
const n8nWebhookUrl = 'https://n8n.ab7digital.com.br/webhook/whatsapp/confirmation';
const n8nApiKey = process.env.N8N_API_KEY;

if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
  console.error('❌ Variáveis de ambiente do Supabase não encontradas');
  process.exit(1);
}

const supabaseAnon = createClient(supabaseUrl, supabaseAnonKey);
const supabaseService = createClient(supabaseUrl, supabaseServiceKey);

// Função para fazer requisições HTTP/HTTPS
function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const isHttps = urlObj.protocol === 'https:';
    const client = isHttps ? https : http;
    
    const requestOptions = {
      hostname: urlObj.hostname,
      port: urlObj.port || (isHttps ? 443 : 80),
      path: urlObj.pathname + urlObj.search,
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      }
    };

    const req = client.request(requestOptions, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve({ status: res.statusCode, data: jsonData });
        } catch (e) {
          resolve({ status: res.statusCode, data: data });
        }
      });
    });

    req.on('error', reject);
    
    if (options.body) {
      req.write(JSON.stringify(options.body));
    }
    
    req.end();
  });
}

async function testPublicBookingFlow() {
  console.log('🧪 TESTE DO FLUXO DE AGENDAMENTO PÚBLICO');
  console.log('==========================================\n');

  let testsResults = {
    professionalExists: false,
    whatsappConfigured: false,
    webhookWorking: false,
    edgeFunctionWorking: false,
    triggerExists: false
  };

  try {
    // 1. Verificar se existem profissionais
    console.log('👤 Verificando profissionais...');
    const { data: professionals, error: profError } = await supabaseAnon
      .from('professionals')
      .select('id, name, whatsapp_number, evolution_instance_id')
      .limit(10);

    if (profError) {
      console.log('❌ Erro ao buscar profissionais:', profError.message);
    } else if (professionals && professionals.length > 0) {
      console.log(`✅ Encontrados ${professionals.length} profissionais`);
      testsResults.professionalExists = true;
      
      // Verificar conexões do WhatsApp na tabela whatsapp_connection
      const { data: connections, error: connError } = await supabaseAnon
        .from('whatsapp_connection')
        .select('professional_id, status, instance_name')
        .eq('status', 'connected');
      
      if (connError) {
        console.log('⚠️  Erro ao verificar conexões WhatsApp:', connError.message);
      } else {
        const connectedProfessionals = professionals.filter(p => 
          connections.some(c => c.professional_id === p.id)
        );
        
        if (connectedProfessionals.length > 0) {
          console.log(`✅ ${connectedProfessionals.length} profissionais com WhatsApp conectado`);
          testsResults.whatsappConfigured = true;
          
          connectedProfessionals.forEach(prof => {
            const connection = connections.find(c => c.professional_id === prof.id);
            console.log(`   - ${prof.name} (ID: ${prof.id}) - Instance: ${connection.instance_name}`);
          });
        } else {
          console.log('⚠️  Nenhum profissional com WhatsApp conectado');
        }
      }
    } else {
      console.log('❌ Nenhum profissional encontrado');
    }

    console.log();

    // 2. Testar webhook do n8n diretamente
    console.log('📡 Testando webhook do n8n...');
    try {
      const webhookPayload = {
        professional_id: 'test-prof-id',
        professional_name: 'Profissional Teste',
        service_name: 'Consulta Teste',
        appointment_date: '2024-01-15',
        appointment_time: '14:00',
        client_name: 'Cliente Teste',
        client_phone: '11999999999',
        confirmation_code: 'TEST123'
      };

      const webhookResponse = await makeRequest(n8nWebhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': 'ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd'
        },
        body: webhookPayload
      });

      console.log(`Status: ${webhookResponse.status}`);
      if (webhookResponse.status === 200) {
        console.log('✅ Webhook do n8n funcionando');
        testsResults.webhookWorking = true;
      } else {
        console.log('❌ Webhook do n8n com problema');
      }
      console.log('Resposta:', webhookResponse.data);
    } catch (error) {
      console.log('❌ Erro ao testar webhook:', error.message);
    }

    console.log();

    // 3. Testar função Edge send-whatsapp
    console.log('⚡ Testando função Edge send-whatsapp...');
    try {
      const edgePayload = {
        number: '11999999999',
        message: 'Teste de confirmação de agendamento',
        appointment_id: 'test-appointment-id'
      };

      const edgeResponse = await makeRequest(`${supabaseUrl}/functions/v1/send-whatsapp`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${supabaseAnonKey}`,
          'Content-Type': 'application/json'
        },
        body: edgePayload
      });

      console.log(`Status: ${edgeResponse.status}`);
      if (edgeResponse.status === 200) {
        console.log('✅ Função Edge funcionando');
        testsResults.edgeFunctionWorking = true;
      } else {
        console.log('❌ Função Edge com problema');
      }
      console.log('Resposta:', edgeResponse.data);
    } catch (error) {
      console.log('❌ Erro ao testar função Edge:', error.message);
    }

    console.log();

    // 4. Verificar se o trigger existe no banco
    console.log('🔍 Verificando trigger do banco de dados...');
    try {
      const { data: triggerInfo, error: triggerError } = await supabaseService
        .from('information_schema.triggers')
        .select('trigger_name, event_manipulation, event_object_table')
        .eq('trigger_name', 'appointment_confirmation_trigger');
      
      if (triggerError) {
        console.log('⚠️  Não foi possível verificar triggers:', triggerError.message);
      } else if (triggerInfo && triggerInfo.length > 0) {
        console.log('✅ Trigger de confirmação encontrado');
        console.log('📋 Trigger encontrado:', triggerInfo[0]);
        testsResults.triggerExists = true;
      } else {
        console.log('❌ Trigger de confirmação não encontrado');
      }
    } catch (error) {
      console.log('⚠️  Erro ao verificar triggers:', error.message);
    }

    console.log();

  } catch (error) {
    console.error('❌ Erro geral no teste:', error.message);
  }

  // Resumo final
  console.log('📊 RESUMO DOS TESTES');
  console.log('====================');
  console.log(`👤 Profissionais ativos: ${testsResults.professionalExists ? '✅ PASSOU' : '❌ FALHOU'}`);
  console.log(`📱 WhatsApp configurado: ${testsResults.whatsappConfigured ? '✅ PASSOU' : '❌ FALHOU'}`);
  console.log(`📡 Webhook n8n: ${testsResults.webhookWorking ? '✅ PASSOU' : '❌ FALHOU'}`);
  console.log(`⚡ Função Edge: ${testsResults.edgeFunctionWorking ? '✅ PASSOU' : '❌ FALHOU'}`);
  console.log(`🔍 Trigger do banco: ${testsResults.triggerExists ? '✅ PASSOU' : '❌ FALHOU'}`);
  
  const passedTests = Object.values(testsResults).filter(Boolean).length;
  const totalTests = Object.keys(testsResults).length;
  
  console.log();
  console.log(`🎯 RESULTADO FINAL: ${passedTests}/${totalTests} testes passaram`);
  
  if (passedTests === totalTests) {
    console.log('🎉 Todos os testes passaram! O fluxo de confirmação está configurado corretamente.');
  } else {
    console.log('⚠️  Alguns testes falharam. Verifique a configuração.');
  }

  console.log();
  console.log('📋 PRÓXIMOS PASSOS:');
  if (!testsResults.professionalExists) {
    console.log('1. Criar pelo menos um profissional ativo no sistema');
  }
  if (!testsResults.whatsappConfigured) {
    console.log('2. Configurar e conectar WhatsApp para pelo menos um profissional');
  }
  if (!testsResults.webhookWorking) {
    console.log('3. Verificar configuração do webhook do n8n');
  }
  if (!testsResults.edgeFunctionWorking) {
    console.log('4. Verificar função Edge send-whatsapp no Supabase');
  }
  if (!testsResults.triggerExists) {
    console.log('5. Criar trigger de confirmação no banco de dados');
  }
  console.log('6. Testar criando um agendamento real na página pública');
  console.log('7. Monitorar logs do n8n para verificar se o webhook está sendo chamado');
}

testPublicBookingFlow().catch(console.error);