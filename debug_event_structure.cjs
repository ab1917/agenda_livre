const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function debugEventStructure() {
  try {
    console.log('🔍 Analisando estrutura dos eventos...');
    console.log('=' .repeat(60));
    
    // Buscar evento específico
    const { data: event, error } = await supabase
      .from('webhook_events')
      .select('*')
      .eq('id', 23)
      .single();
    
    if (error) {
      console.error('❌ Erro ao buscar evento:', error);
      return;
    }
    
    console.log('📋 Evento encontrado:');
    console.log(`- ID: ${event.id}`);
    console.log(`- Tipo: ${event.event_type}`);
    console.log(`- Data: ${new Date(event.created_at).toLocaleString('pt-BR')}`);
    
    console.log('\n📦 Estrutura do event_data:');
    console.log('Tipo:', typeof event.event_data);
    console.log('Keys:', Object.keys(event.event_data || {}));
    
    if (event.event_data) {
      // Verificar se tem propriedade 'data'
      if (event.event_data.data) {
        console.log('\n📋 event_data.data existe');
        console.log('Tipo de data:', typeof event.event_data.data);
        console.log('Keys de data:', Object.keys(event.event_data.data || {}));
        
        // Verificar se tem propriedade 'object'
        if (event.event_data.data.object) {
          console.log('\n📋 event_data.data.object existe');
          console.log('Tipo de object:', typeof event.event_data.data.object);
          console.log('Keys de object:', Object.keys(event.event_data.data.object || {}));
          
          const sessionData = event.event_data.data.object;
          console.log('\n🎯 Dados da sessão encontrados:');
          console.log(`- ID: ${sessionData.id}`);
          console.log(`- Customer: ${sessionData.customer}`);
          console.log(`- Subscription: ${sessionData.subscription}`);
          console.log(`- Client Reference ID: ${sessionData.client_reference_id}`);
          console.log(`- Payment Status: ${sessionData.payment_status}`);
          console.log(`- Status: ${sessionData.status}`);
        } else {
          console.log('\n❌ event_data.data.object NÃO existe');
        }
      } else {
        console.log('\n❌ event_data.data NÃO existe');
      }
      
      // Verificar se os dados estão diretamente no event_data
      if (event.event_data.id) {
        console.log('\n📋 Dados estão diretamente no event_data:');
        console.log(`- ID: ${event.event_data.id}`);
        console.log(`- Customer: ${event.event_data.customer}`);
        console.log(`- Subscription: ${event.event_data.subscription}`);
        console.log(`- Client Reference ID: ${event.event_data.client_reference_id}`);
        console.log(`- Payment Status: ${event.event_data.payment_status}`);
        console.log(`- Status: ${event.event_data.status}`);
      }
    }
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ Análise concluída!');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

debugEventStructure();