import { supabasePublic } from '../integrations/supabase/singletonClient';

async function createTestProfessional() {
  try {
    console.log('Criando profissional de teste...');
    
    const { data, error } = await supabasePublic
      .from('professionals')
      .insert([
        {
          name: 'Comercial Safety BR',
          slug: 'comercialsafetybr79combr',
          bio: 'Profissional de teste para agendamento público',
          phone: '47999999999',
          email: 'comercial@safetybr79.com.br',
          is_active: true
        }
      ])
      .select();
    
    if (error) {
      console.error('Erro ao criar profissional:', error);
      return;
    }
    
    console.log('Profissional criado com sucesso:', data);
    
    // Criar um serviço de teste para o profissional
    if (data && data.length > 0) {
      const professionalId = data[0].id;
      
      const { data: serviceData, error: serviceError } = await supabasePublic
        .from('services')
        .insert([
          {
            professional_id: professionalId,
            name: 'Serviço de Teste',
            description: 'Serviço para teste de agendamento público',
            duration: 30,
            price: 50,
            is_active: true
          }
        ])
        .select();
      
      if (serviceError) {
        console.error('Erro ao criar serviço:', serviceError);
        return;
      }
      
      console.log('Serviço criado com sucesso:', serviceData);
    }
  } catch (err) {
    console.error('Erro inesperado:', err);
  }
}

createTestProfessional();
