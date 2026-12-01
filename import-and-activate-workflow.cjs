// Script para importar e ativar o workflow no N8N
const fs = require('fs');
const https = require('https');

// Configurações do N8N
const N8N_CONFIG = {
  BASE_URL: 'https://n8n.ab7digital.com.br',
  API_KEY: 'ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd'
};

// Função para fazer requisição HTTP com autenticação básica
function makeAuthenticatedRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    
    const requestOptions = {
      hostname: urlObj.hostname,
      port: urlObj.port || 443,
      path: urlObj.pathname + urlObj.search,
      method: options.method || 'GET',
      headers: {
        'X-N8N-API-KEY': N8N_CONFIG.API_KEY,
        'Content-Type': 'application/json',
        'User-Agent': 'N8N-Import-Script/1.0',
        ...options.headers
      },
      rejectUnauthorized: false
    };
    
    if (options.body) {
      const bodyData = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
      requestOptions.headers['Content-Length'] = Buffer.byteLength(bodyData);
    }
    
    const req = https.request(requestOptions, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve({ status: res.statusCode, data: jsonData, headers: res.headers });
        } catch (e) {
          resolve({ status: res.statusCode, data: data, headers: res.headers });
        }
      });
    });
    
    req.on('error', (error) => {
      reject(error);
    });
    
    if (options.body) {
      const bodyData = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
      req.write(bodyData);
    }
    
    req.end();
  });
}

async function importAndActivateWorkflow() {
  console.log('📥 === IMPORTANDO E ATIVANDO WORKFLOW N8N ===');
  console.log('');
  
  try {
    // Carregar o workflow do arquivo
    console.log('📂 Carregando workflow do arquivo...');
    const workflowPath = '/www/wwwroot/agenda_livre/n8n/whatsapp_connection_workflow_multi_client.json';
    
    if (!fs.existsSync(workflowPath)) {
      console.log('❌ Arquivo do workflow não encontrado:', workflowPath);
      return;
    }
    
    const workflowData = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));
    console.log(`✅ Workflow carregado: ${workflowData.name}`);
    console.log(`📊 Nós: ${workflowData.nodes.length}, Conexões: ${Object.keys(workflowData.connections).length}`);
    console.log('');
    
    // Verificar workflows existentes
    console.log('🔍 Verificando workflows existentes...');
    const listResponse = await makeAuthenticatedRequest(`${N8N_CONFIG.BASE_URL}/api/v1/workflows`);
    
    if (listResponse.status !== 200) {
      console.log('❌ Erro ao listar workflows:', listResponse.data);
      return;
    }
    
    console.log(`📋 Encontrados ${listResponse.data?.data?.length || 0} workflows`);
    
    // Procurar workflow existente com o mesmo nome
    const existingWorkflow = listResponse.data?.data?.find(w => w.name === workflowData.name);
    
    let workflowId;
    
    if (existingWorkflow) {
      console.log(`🔄 Workflow existente encontrado (ID: ${existingWorkflow.id})`);
      console.log('📝 Atualizando workflow existente...');
      
      // Atualizar workflow existente
      const updateResponse = await makeAuthenticatedRequest(
        `${N8N_CONFIG.BASE_URL}/api/v1/workflows/${existingWorkflow.id}`,
        {
          method: 'PUT',
          body: workflowData
        }
      );
      
      if (updateResponse.status === 200) {
        console.log('✅ Workflow atualizado com sucesso');
        workflowId = existingWorkflow.id;
      } else {
        console.log('❌ Erro ao atualizar workflow:', updateResponse.data);
        return;
      }
    } else {
      console.log('➕ Criando novo workflow...');
      
      // Criar novo workflow
      const createResponse = await makeAuthenticatedRequest(
        `${N8N_CONFIG.BASE_URL}/api/v1/workflows`,
        {
          method: 'POST',
          body: workflowData
        }
      );
      
      if (createResponse.status === 200 || createResponse.status === 201) {
        console.log('✅ Workflow criado com sucesso');
        workflowId = createResponse.data.id;
      } else {
        console.log('❌ Erro ao criar workflow:', createResponse.data);
        return;
      }
    }
    
    console.log('');
    
    // Ativar o workflow
    console.log(`🔄 Ativando workflow (ID: ${workflowId})...`);
    const activateResponse = await makeAuthenticatedRequest(
      `${N8N_CONFIG.BASE_URL}/api/v1/workflows/${workflowId}/activate`,
      {
        method: 'POST'
      }
    );
    
    if (activateResponse.status === 200) {
      console.log('✅ Workflow ativado com sucesso!');
      console.log('🎯 Webhook agora deve estar disponível em:');
      console.log(`   ${N8N_CONFIG.BASE_URL}/webhook/evolution-api-multi`);
    } else {
      console.log('❌ Erro ao ativar workflow:', activateResponse.data);
    }
    
    console.log('');
    
    // Verificar status final
    console.log('🔍 Verificando status final...');
    const statusResponse = await makeAuthenticatedRequest(
      `${N8N_CONFIG.BASE_URL}/api/v1/workflows/${workflowId}`
    );
    
    if (statusResponse.status === 200) {
      const workflow = statusResponse.data;
      console.log(`📊 Status do workflow:`);
      console.log(`   - Nome: ${workflow.name}`);
      console.log(`   - ID: ${workflow.id}`);
      console.log(`   - Ativo: ${workflow.active ? '✅ SIM' : '❌ NÃO'}`);
      console.log(`   - Nós: ${workflow.nodes.length}`);
    }
    
  } catch (error) {
    console.log('💥 Erro durante a importação:', error.message);
  }
  
  console.log('');
  console.log('📊 === IMPORTAÇÃO CONCLUÍDA ===');
}

// Executar importação
importAndActivateWorkflow().catch(console.error);