#!/usr/bin/env node

/**
 * Script para corrigir a chave da Evolution API nos arquivos de configuração
 * A chave correta é: ODRlMTk3Y2YtY2VmMS00NzczLWFkYTAtODljM2ZmMDIxZTRj
 * A chave incorreta era: evolution123
 */

const fs = require('fs');
const path = require('path');

// Chaves
const OLD_KEY = 'evolution123';
const NEW_KEY = 'ODRlMTk3Y2YtY2VmMS00NzczLWFkYTAtODljM2ZmMDIxZTRj';

// Arquivos para atualizar
const FILES_TO_UPDATE = [
  'public/assets/whatsappInstanceManager-DmUK2WHh.js',
  'public/assets/whatsappInstanceManager-fixed.js',
  'public/assets/whatsappInstanceManager-UfxiG3op.js',
  'public/assets/whatsappInstanceManager-CgvHs6xF.js',
  'public/assets/whatsappInstanceManager-npAbKbg1.js'
];

console.log('🔧 === CORREÇÃO DA CHAVE DA EVOLUTION API ===');
console.log(`📋 Chave antiga: ${OLD_KEY}`);
console.log(`📋 Chave nova: ${NEW_KEY}`);
console.log('');

// Função para atualizar um arquivo
function updateFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) {
      console.log(`⚠️  Arquivo não encontrado: ${filePath}`);
      return false;
    }

    const content = fs.readFileSync(filePath, 'utf8');
    
    if (!content.includes(OLD_KEY)) {
      console.log(`ℹ️  Arquivo já atualizado: ${filePath}`);
      return true;
    }

    const updatedContent = content.replace(new RegExp(OLD_KEY, 'g'), NEW_KEY);
    fs.writeFileSync(filePath, updatedContent, 'utf8');
    
    console.log(`✅ Arquivo atualizado: ${filePath}`);
    return true;
  } catch (error) {
    console.log(`❌ Erro ao atualizar ${filePath}: ${error.message}`);
    return false;
  }
}

// Atualizar todos os arquivos
let successCount = 0;
let totalCount = 0;

for (const file of FILES_TO_UPDATE) {
  totalCount++;
  if (updateFile(file)) {
    successCount++;
  }
}

console.log('');
console.log(`📊 Resultado: ${successCount}/${totalCount} arquivos processados com sucesso`);

// Testar a conectividade com a nova chave
console.log('');
console.log('🧪 === TESTANDO CONECTIVIDADE COM A NOVA CHAVE ===');

const https = require('https');

function testEvolutionAPI() {
  return new Promise((resolve) => {
    const options = {
      hostname: 'evo.ab7digital.com.br',
      path: '/instance/fetchInstances',
      method: 'GET',
      headers: {
        'apikey': NEW_KEY,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      timeout: 10000
    };

    const req = https.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        if (res.statusCode === 200) {
          try {
            const instances = JSON.parse(data);
            console.log(`✅ Evolution API respondeu com sucesso`);
            console.log(`📊 ${instances.length} instâncias encontradas`);
            
            // Mostrar instâncias do profissional específico
            const targetInstance = instances.find(i => i.name === 'prof_87aebc36_62b9_4481_bb3b_4b997b8149b2');
            if (targetInstance) {
              console.log(`🎯 Instância do profissional encontrada:`);
              console.log(`   Nome: ${targetInstance.name}`);
              console.log(`   Status: ${targetInstance.connectionStatus}`);
              console.log(`   Telefone: ${targetInstance.ownerJid || 'N/A'}`);
            }
            
            resolve(true);
          } catch (error) {
            console.log(`❌ Erro ao parsear resposta: ${error.message}`);
            resolve(false);
          }
        } else {
          console.log(`❌ Evolution API retornou erro: ${res.statusCode}`);
          console.log(`📄 Resposta: ${data}`);
          resolve(false);
        }
      });
    });

    req.on('error', (error) => {
      console.log(`❌ Erro de conexão: ${error.message}`);
      resolve(false);
    });

    req.on('timeout', () => {
      console.log(`❌ Timeout na conexão`);
      req.destroy();
      resolve(false);
    });

    req.end();
  });
}

// Executar teste
testEvolutionAPI().then((success) => {
  console.log('');
  if (success) {
    console.log('🎉 === CORREÇÃO CONCLUÍDA COM SUCESSO ===');
    console.log('✅ A chave da Evolution API foi corrigida e testada');
    console.log('✅ A conectividade está funcionando');
  } else {
    console.log('⚠️  === CORREÇÃO PARCIAL ===');
    console.log('✅ Arquivos foram atualizados');
    console.log('❌ Mas ainda há problemas de conectividade');
  }
});