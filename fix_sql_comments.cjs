// Script para corrigir comentários SQL problemáticos
require('dotenv').config();
const fs = require('fs');
const path = require('path');

// Função para buscar arquivos SQL recursivamente
function findSQLFiles(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  
  files.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isDirectory()) {
      // Pular diretórios node_modules, .git, dist, etc.
      if (!['node_modules', '.git', 'dist', 'dist_backup', '.next'].includes(file)) {
        findSQLFiles(filePath, fileList);
      }
    } else if (file.endsWith('.sql')) {
      fileList.push(filePath);
    }
  });
  
  return fileList;
}

// Função para corrigir comentários em um arquivo SQL
function fixSQLComments(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    let hasChanges = false;
    
    // Dividir em linhas para processar
    const lines = content.split('\n');
    const fixedLines = lines.map(line => {
      // Se a linha começa com //, converter para comentário SQL válido
      if (line.trim().startsWith('//')) {
        hasChanges = true;
        return line.replace(/^\/\//, '--');
      }
      return line;
    });
    
    if (hasChanges) {
      const fixedContent = fixedLines.join('\n');
      fs.writeFileSync(filePath, fixedContent, 'utf8');
      console.log(`✅ Corrigido: ${filePath}`);
      return true;
    }
    
    return false;
  } catch (error) {
    console.error(`❌ Erro ao processar ${filePath}:`, error.message);
    return false;
  }
}

// Função principal
function main() {
  console.log('🔧 Procurando e corrigindo comentários SQL problemáticos...');
  console.log('=' .repeat(60));
  
  const projectRoot = '/www/wwwroot/agenda_livre';
  const sqlFiles = findSQLFiles(projectRoot);
  
  console.log(`📋 Encontrados ${sqlFiles.length} arquivos SQL`);
  
  if (sqlFiles.length === 0) {
    console.log('ℹ️ Nenhum arquivo SQL encontrado');
    return;
  }
  
  let fixedCount = 0;
  
  sqlFiles.forEach(filePath => {
    console.log(`\n🔍 Verificando: ${filePath}`);
    
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      
      // Verificar se contém comentários problemáticos
      const hasProblematicComments = content.includes('// No frontend') || 
                                   content.includes('// Para páginas') ||
                                   /^\/\//m.test(content);
      
      if (hasProblematicComments) {
        console.log('⚠️ Comentários problemáticos encontrados');
        
        if (fixSQLComments(filePath)) {
          fixedCount++;
        }
      } else {
        console.log('✅ Arquivo OK');
      }
    } catch (error) {
      console.error(`❌ Erro ao ler arquivo: ${error.message}`);
    }
  });
  
  console.log('\n' + '=' .repeat(60));
  console.log(`✅ Processo concluído!`);
  console.log(`📋 Arquivos corrigidos: ${fixedCount}`);
  
  if (fixedCount > 0) {
    console.log('\n💡 Próximos passos:');
    console.log('   1. Os comentários // foram convertidos para --');
    console.log('   2. Execute novamente os scripts SQL se necessário');
    console.log('   3. Verifique se os erros de sintaxe foram resolvidos');
  }
}

// Executar o script
main();