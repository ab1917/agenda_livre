const fs = require('fs');

const jsonPath = '/www/wwwroot/agenda_livre/n8n/Confimação Agendamento WhatsApp.json';
const workflowId = 'KQudXCbWRvUcggRD';

async function update() {
    try {
        const jsonContent = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
        
        const response = await fetch(`http://127.0.0.1:5678/api/v1/workflows/${workflowId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'X-N8n-Api-Key': process.env.N8N_API_KEY || 'agenda_livre_api_key' // Need the correct API key or we can just ask the user to import the file manually
            },
            body: JSON.stringify({
                nodes: jsonContent.nodes,
                connections: jsonContent.connections,
                settings: jsonContent.settings
            })
        });
        
        if (response.ok) {
            console.log('Workflow updated successfully!');
        } else {
            console.error('Failed to update workflow:', response.status, await response.text());
        }
    } catch (e) {
        console.error('Error:', e);
    }
}
// update();
