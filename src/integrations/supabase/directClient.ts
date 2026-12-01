/**
 * Cliente direto do Supabase com chaves fixas
 * Este arquivo cria um cliente do Supabase com chaves fixas para garantir que a autenticação funcione
 */

import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

// Chaves fixas do Supabase
const FIXED_SUPABASE_URL = "https://dxurcwpunwrzispdckdh.supabase.co";
const FIXED_SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR4dXJjd3B1bndyemlzcGRja2RoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU5MDI2ODQsImV4cCI6MjA4MTQ3ODY4NH0.UmL_GFqbiLHJsvUOvhAuAYAAf8rYXx5TONcUJpeDvAw";

// Criar cliente do Supabase com chaves fixas
export const directSupabase = createClient<Database>(FIXED_SUPABASE_URL, FIXED_SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
    storageKey: 'agenda-livre-auth-direct-v4'
  }
});

// Função para fazer login diretamente
export async function directLogin(email: string, password: string) {
  try {
    console.log('🔑 Tentando login direto com cliente fixo');
    
    const { data, error } = await directSupabase.auth.signInWithPassword({
      email,
      password
    });
    
    if (error) {
      console.error('❌ Erro no login direto:', error);
      return { success: false, error };
    }
    
    console.log('✅ Login direto bem-sucedido!');
    return { success: true, data };
  } catch (error) {
    console.error('❌ Exceção no login direto:', error);
    return { success: false, error };
  }
}

// Adicionar ao objeto window para acesso via console
if (typeof window !== 'undefined') {
  (window as any).directLogin = directLogin;
}

// Declaração para TypeScript
declare global {
  interface Window {
    directLogin?: typeof directLogin;
  }
}