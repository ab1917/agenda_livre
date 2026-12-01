/**
 * Utilitário para verificar a chave de API que está sendo usada na requisição
 */

import { SUPABASE_URL, SUPABASE_ANON_KEY } from '@/config/supabase';

export async function checkApiKey() {
  try {
    console.log('🔍 Verificando chave de API do Supabase');
    
    // Fazer uma requisição simples para a API do Supabase
    const response = await fetch(`${SUPABASE_URL}/rest/v1/`, {
      method: 'GET',
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      }
    });
    
    // Verificar a resposta
    console.log('📊 Status da resposta:', response.status);
    console.log('📄 Cabeçalhos da resposta:', Object.fromEntries(response.headers.entries()));
    
    // Verificar se a chave é válida
    if (response.status === 401) {
      console.error('❌ Chave de API inválida');
      return {
        success: false,
        status: response.status,
        message: 'Chave de API inválida'
      };
    }
    
    console.log('✅ Chave de API válida!');
    return {
      success: true,
      status: response.status
    };
  } catch (error) {
    console.error('❌ Erro ao verificar chave de API:', error);
    return {
      success: false,
      error: 'Erro ao verificar chave de API',
      message: error instanceof Error ? error.message : 'Erro desconhecido'
    };
  }
}

// Adicionar ao objeto window para acesso via console
if (typeof window !== 'undefined') {
  (window as any).checkApiKey = checkApiKey;
}

// Declaração para TypeScript
declare global {
  interface Window {
    checkApiKey?: typeof checkApiKey;
  }
}