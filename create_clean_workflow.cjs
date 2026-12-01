const fs = require('fs');
const { execSync } = require('child_process');

// Read the corrected workflow
const workflowContent = fs.readFileSync('/www/wwwroot/agenda_livre/n8n/whatsapp-reminder-enhanced.json', 'utf8');
const workflow = JSON.parse(workflowContent);

// Remove ID to create a new workflow
delete workflow.id;

// Remove problematic fields
delete workflow.createdAt;
delete workflow.updatedAt;
delete workflow.versionId;
delete workflow.triggerCount;
delete workflow.tags;
delete workflow.meta;
delete workflow.pinData;
delete workflow.staticData;

// Set as active
workflow.active = true;
workflow.name = 'Lembrete Agendamento Fixed';

// Write to a clean file
fs.writeFileSync('/tmp/workflow-clean.json', JSON.stringify([workflow], null, 2));

console.log('✅ Clean workflow file created');
console.log('📝 Workflow name:', workflow.name);
console.log('🔄 Active:', workflow.active);
console.log('📁 File saved to: /tmp/workflow-clean.json');

// Copy to n8n container
try {
  execSync('docker cp /tmp/workflow-clean.json n8n:/tmp/workflow-clean.json');
  console.log('✅ File copied to n8n container');
} catch (error) {
  console.error('❌ Error copying file:', error.message);
}