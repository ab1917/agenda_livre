const fetch = require('node-fetch');
const fs = require('fs');
require('dotenv').config();

async function importWorkflow() {
  try {
    const workflow = JSON.parse(fs.readFileSync('/tmp/workflow-fixed.json', 'utf8'));
    
    const response = await fetch(`https://n8n.ab7digital.com.br/api/v1/workflows`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-N8N-API-KEY': process.env.N8N_API_KEY
      },
      body: JSON.stringify(workflow)
    });
    
    if (response.ok) {
      const result = await response.json();
      console.log('✅ Workflow imported successfully:', result.name);
      console.log('📋 Workflow ID:', result.id);
      
      // Activate the workflow
      const activateResponse = await fetch(`https://n8n.ab7digital.com.br/api/v1/workflows/${result.id}/activate`, {
        method: 'POST',
        headers: {
          'X-N8N-API-KEY': process.env.N8N_API_KEY
        }
      });
      
      if (activateResponse.ok) {
        console.log('✅ Workflow activated successfully');
      } else {
        console.log('❌ Failed to activate workflow:', await activateResponse.text());
      }
    } else {
      console.log('❌ Failed to import workflow:', await response.text());
    }
  } catch (error) {
    console.error('❌ Error importing workflow:', error.message);
  }
}

importWorkflow();