const fs = require('fs');
const { execSync } = require('child_process');

// Read the current workflow
const workflowContent = fs.readFileSync('/tmp/current-workflow.json', 'utf8');
const workflows = JSON.parse(workflowContent);
const workflow = workflows[0];

console.log('📋 Current workflow:', workflow.name);
console.log('🆔 ID:', workflow.id);

// Find the "Buscar Conexão WhatsApp" node
const connectionNode = workflow.nodes.find(node => node.name === 'Buscar Conexão WhatsApp');

if (connectionNode) {
  console.log('🔍 Found connection node:', connectionNode.id);
  
  // Update the filters to include professional_id
  connectionNode.parameters.filters.conditions = [
    {
      "keyName": "professional_id",
      "keyValue": "={{ $('Buscar Agendamento').item.json.professional_id }}"
    },
    {
      "keyName": "status",
      "keyValue": "connected"
    }
  ];
  
  console.log('✅ Updated connection node filters');
  console.log('🔧 New conditions:', connectionNode.parameters.filters.conditions);
} else {
  console.error('❌ Connection node not found!');
  process.exit(1);
}

// Remove ID to create a new workflow
delete workflow.id;
workflow.name = 'Lembrete Agendamento Fixed';
workflow.active = true;

// Clean up problematic fields
delete workflow.createdAt;
delete workflow.updatedAt;
delete workflow.versionId;
delete workflow.triggerCount;
delete workflow.tags;

// Write the fixed workflow
fs.writeFileSync('/tmp/workflow-fixed-final.json', JSON.stringify([workflow], null, 2));

console.log('✅ Fixed workflow saved to /tmp/workflow-fixed-final.json');
console.log('📝 New name:', workflow.name);

// Copy to n8n container
try {
  execSync('docker cp /tmp/workflow-fixed-final.json n8n:/tmp/workflow-fixed-final.json');
  console.log('✅ File copied to n8n container');
} catch (error) {
  console.error('❌ Error copying file:', error.message);
}