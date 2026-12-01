/**
 * Utilitário para gerenciar chaves de API
 * Permite armazenar e recuperar chaves de API no localStorage
 */

// Constantes para chaves de armazenamento
const STORAGE_KEYS = {
  EVOLUTION_API_KEY: 'evolution_api_key',
};

/**
 * Classe para gerenciar chaves de API
 */
export class ApiKeyConfig {
  /**
   * Salva a chave da Evolution API no localStorage
   * @param apiKey Chave da API para salvar
   */
  static saveEvolutionApiKey(apiKey: string): void {
    if (!apiKey) return;
    localStorage.setItem(STORAGE_KEYS.EVOLUTION_API_KEY, apiKey);
    console.log('✅ Chave da Evolution API salva com sucesso');
  }

  /**
   * Recupera a chave da Evolution API do localStorage
   * @returns A chave da API ou null se não estiver definida
   */
  static getEvolutionApiKey(): string | null {
    return localStorage.getItem(STORAGE_KEYS.EVOLUTION_API_KEY);
  }

  /**
   * Verifica se a chave da Evolution API está definida
   * @returns true se a chave estiver definida, false caso contrário
   */
  static hasEvolutionApiKey(): boolean {
    return !!this.getEvolutionApiKey();
  }

  /**
   * Remove a chave da Evolution API do localStorage
   */
  static clearEvolutionApiKey(): void {
    localStorage.removeItem(STORAGE_KEYS.EVOLUTION_API_KEY);
    console.log('🗑️ Chave da Evolution API removida');
  }
}
