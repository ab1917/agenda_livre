const fs = require('fs');

const jsonPath = '/www/wwwroot/agenda_livre/n8n/Confimação Agendamento WhatsApp.json';
const htmlPath = '/www/wwwroot/agenda_livre/email-templates/appointment-confirmation-n8n.html';

const htmlContent = fs.readFileSync(htmlPath, 'utf8');
const jsonContent = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));

// Find the Send email node
const emailNode = jsonContent.nodes.find(n => n.name === 'Send email');

if (emailNode) {
    emailNode.parameters.html = htmlContent;
    delete emailNode.disabled;
    
    // Save back
    fs.writeFileSync(jsonPath, JSON.stringify(jsonContent, null, 2), 'utf8');
    console.log('Successfully updated Send email node with HTML template and enabled it.');
} else {
    console.error('Send email node not found!');
}
