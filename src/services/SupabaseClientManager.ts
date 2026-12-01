import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Database } from '@/database.types';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '@/config/supabase';
import { supabase } from '@/integrations/supabase/client';

/**
 * Interface para o gerenciador de clientes Supabase
 */
export interface SupabaseClientManager {
  getAnonClient(): SupabaseClient<Database>;
  getServiceClient(): SupabaseClient<Database> | null;
  executeWithServiceRole<T>(operation: (client: SupabaseClient<Database>) => Promise<T>): Promise<T>;
  executeWithFallback<T>(
    serviceOperation: (client: SupabaseClient<Database>) => Promise<T>,
    anonFallback: (client: SupabaseClient<Database>) => Promise<T>
  ): Promise<T>;
}

/**
 * Resultado de operação com informações de qualidade
 */
export interface OperationResult<T> {
  data: T;
  source: 'service_role' | 'anon' | 'fallback';
  quality: 'high' | 'medium' | 'low';
  corrections: string[];
  timestamp: string;
}

/**
 * Implementação do gerenciador de clientes Supabase
 * Gerencia acesso seguro entre cliente anônimo e service role
 */
class SupabaseClientManagerImpl implements SupabaseClientManager {
  private anonClient: SupabaseClient<Database>;
  private supabaseUrl: string;

  constructor() {
    // Configurar URL do Supabase
    this.supabaseUrl = SUPABASE_URL;
    if (!this.supabaseUrl) {
      throw new Error('VITE_SUPABASE_URL não configurado');
    }

    // Configurar cliente anônimo
    const anonKey = SUPABASE_ANON_KEY;
    if (!anonKey) {
      throw new Error('VITE_SUPABASE_ANON_KEY não configurado');
    }

    // Use the singleton client if available (browser environment), otherwise create a new one
    if (typeof window !== 'undefined') {
      this.anonClient = supabase;
    } else {
      this.anonClient = createClient<Database>(this.supabaseUrl, anonKey);
    }
    
    console.log('✅ Client Manager initialized (Safe Mode)');
  }

  /**
   * Retorna o cliente anônimo (sempre disponível)
   */
  getAnonClient(): SupabaseClient<Database> {
    return this.anonClient;
  }

  /**
   * Retorna o cliente service role (pode ser null)
   */
  getServiceClient(): SupabaseClient<Database> | null {
    return null; // Service Role never available on client
  }

  /**
   * Executa operação com service role, com fallback para erro
   */
  async executeWithServiceRole<T>(
    operation: (client: SupabaseClient<Database>) => Promise<T>
  ): Promise<T> {
    throw new Error('Service role client não disponível no ambiente cliente');
  }

  /**
   * Executa operação com service role, com fallback para cliente anônimo
   */
  async executeWithFallback<T>(
    serviceOperation: (client: SupabaseClient<Database>) => Promise<T>,
    anonFallback: (client: SupabaseClient<Database>) => Promise<T>
  ): Promise<T> {
    // Fallback direto para cliente anônimo
    try {
      const result = await anonFallback(this.anonClient);
      this.logAccess('anon', 'success');
      return result;
    } catch (error) {
      this.logAccess('anon', 'error', error);
      throw error;
    }
  }

  /**
   * Executa operação com resultado detalhado incluindo fonte e qualidade
   */
  async executeWithQualityInfo<T>(
    serviceOperation: (client: SupabaseClient<Database>) => Promise<T>,
    anonFallback: (client: SupabaseClient<Database>) => Promise<T>,
    corrections: string[] = []
  ): Promise<OperationResult<T>> {
    const timestamp = new Date().toISOString();

    corrections.push('Service role client not available (Client-side security)');

    // Fallback para cliente anônimo
    try {
      const data = await anonFallback(this.anonClient);
      this.logAccess('anon', 'success');
      
      return {
        data,
        source: 'anon',
        quality: 'medium', // Downgraded quality info since we don't use service role
        corrections,
        timestamp
      };
    } catch (error) {
      this.logAccess('anon', 'error', error);
      throw error;
    }
  }

  /**
   * Verifica se o service role client está disponível
   */
  hasServiceRole(): boolean {
    return false;
  }

  /**
   * Obtém informações sobre o status dos clientes
   */
  getClientStatus(): {
    anonAvailable: boolean;
    serviceRoleAvailable: boolean;
    recommendedClient: 'service_role' | 'anon';
  } {
    return {
      anonAvailable: true,
      serviceRoleAvailable: false,
      recommendedClient: 'anon'
    };
  }

  /**
   * Log de acesso para auditoria
   */
  private logAccess(
    clientType: 'service_role' | 'anon',
    status: 'success' | 'error' | 'fallback',
    error?: any
  ): void {
    const logEntry = {
      timestamp: new Date().toISOString(),
      clientType,
      status,
      error: error?.message || null,
      userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : 'server'
    };

    // Em desenvolvimento, log no console
    if (import.meta.env.DEV) {
      if (status === 'error') {
        console.error('🔒 Supabase Access Log:', logEntry);
      } else {
        // console.log('🔒 Supabase Access Log:', logEntry);
      }
    }
  }

  /**
   * Testa conectividade dos clientes
   */
  async testConnectivity(): Promise<{
    anon: { available: boolean; error?: string };
    serviceRole: { available: boolean; error?: string };
  }> {
    const results = {
      anon: { available: false, error: undefined as string | undefined },
      serviceRole: { available: false, error: 'Not available on client' as string | undefined }
    };

    // Testar cliente anônimo
    try {
      await this.anonClient.from('professionals').select('id').limit(1);
      results.anon.available = true;
    } catch (error) {
      results.anon.error = error instanceof Error ? error.message : 'Unknown error';
    }

    return results;
  }
}

// Instância singleton
export const supabaseClientManager = new SupabaseClientManagerImpl();

// Export da classe para testes
export { SupabaseClientManagerImpl };