const fs = require('fs');
const { execSync } = require('child_process');

// Read the corrected workflow
const workflowContent = fs.readFileSync('/www/wwwroot/agenda_livre/n8n/whatsapp-reminder-enhanced.json', 'utf8');
const workflow = JSON.parse(workflowContent);

// Set the correct ID and make it active
workflow.id = 'RLrXBBzVQjJJMXKg';
workflow.active = true;

// Write to a temporary file
fs.writeFileSync('/tmp/workflow-update.json', JSON.stringify(workflow, null, 2));

console.log('✅ Workflow file prepared for update');
console.log('📝 Workflow ID:', workflow.id);
console.log('🔄 Active:', workflow.active);
console.log('📁 File saved to: /tmp/workflow-update.json');

// Copy to n8n container
try {
  execSync('docker cp /tmp/workflow-update.json n8n:/tmp/workflow-update.json');
  console.log('✅ File copied to n8n container');
} catch (error) {
  console.error('❌ Error copying file:', error.message);
}