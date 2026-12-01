/**
 * Proxy CORS para requisições à Evolution API
 * Este utilitário permite fazer requisições à Evolution API sem problemas de CORS
 * usando o serviço CORS Anywhere como intermediário
 */

// URL do serviço CORS Anywhere
const CORS_PROXY_URL = 'https://cors-anywhere.herokuapp.com/';

/**
 * Função para fazer requisições através do proxy CORS
 * @param url URL da requisição
 * @param options Opções da requisição fetch
 * @returns Promise com a resposta da requisição
 */
export async function fetchWithCorsProxy(url: string, options: RequestInit = {}): Promise<Response> {
  // Adicionar o prefixo do proxy CORS à URL
  const proxyUrl = `${CORS_PROXY_URL}${url}`;
  
  console.log(`🔄 Fazendo requisição via CORS proxy para: ${url}`);
  
  try {
    // Fazer a requisição através do proxy CORS
    const response = await fetch(proxyUrl, {
      ...options,
      headers: {
        ...options.headers,
        'X-Requested-With': 'XMLHttpRequest', // Necessário para o CORS Anywhere
      },
    });
    
    // Verificar se a resposta foi bem-sucedida
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Erro na requisição: ${response.status} - ${errorText}`);
    }
    
    return response;
  } catch (error) {
    console.error(`❌ Erro na requisição via CORS proxy: ${error.message}`);
    throw error;
  }
}
