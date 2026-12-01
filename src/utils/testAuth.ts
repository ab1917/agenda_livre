/**
 * Utilitário para testar a autenticação diretamente com a API do Supabase
 * Isso nos ajudará a identificar se o problema está na configuração do cliente ou na API
 */

import { SUPABASE_URL, SUPABASE_ANON_KEY } from '@/config/supabase';

export async function testAuthDirectly(email: string, password: string) {
  try {
    console.log('🔍 Testando autenticação diretamente com a API do Supabase');
    console.log('🌐 URL:', SUPABASE_URL);
    console.log('🔑 Chave:', SUPABASE_ANON_KEY.substring(0, 20) + '...');
    
    // Fazer a requisição diretamente para a API do Supabase
    const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify({ email, password })
    });
    
    // Verificar a resposta
    const data = await response.json();
    
    console.log('📊 Status da resposta:', response.status);
    console.log('📄 Cabeçalhos da resposta:', Object.fromEntries(response.headers.entries()));
    
    if (!response.ok) {
      console.error('❌ Erro na autenticação:', data);
      return {
        success: false,
        status: response.status,
        error: data.error || 'Erro desconhecido',
        message: data.error_description || 'Sem descrição do erro'
      };
    }
    
    console.log('✅ Autenticação bem-sucedida!');
    return {
      success: true,
      data
    };
  } catch (error) {
    console.error('❌ Erro ao fazer a requisição:', error);
    return {
      success: false,
      error: 'Erro ao fazer a requisição',
      message: error instanceof Error ? error.message : 'Erro desconhecido'
    };
  }
}

// Adicionar ao objeto window para acesso via console
if (typeof window !== 'undefined') {
  (window as any).testAuthDirectly = testAuthDirectly;
}

// Declaração para TypeScript
declare global {
  interface Window {
    testAuthDirectly?: typeof testAuthDirectly;
  }
}