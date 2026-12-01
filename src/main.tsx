import React from 'react'
import { supabase, supabasePublic } from './integrations/supabase';

// Garantir que apenas uma instância de cada cliente seja criada
// Verificar se já existem instâncias globais
if (!window.supabaseClient) {
  window.supabaseClient = supabase;
}
if (!window.supabasePublicClient) {
  window.supabasePublicClient = supabasePublic;
}

// Fallback de compatibilidade para código legado que espera 'supabase' global
// @ts-ignore
if (!window.supabase) {
  // @ts-ignore
  window.supabase = supabase;
}

// Importar o restante das dependências
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './styles/normalize.css'
import './styles/ios-fixes.css'
import './index.css'
import { checkAndCleanupAuthTokens } from './utils/logoutHelper'
import { checkPendingRedirect } from './utils/authRedirect'

// Verificar se há um redirecionamento pendente
checkPendingRedirect();

// Sempre renderizar a aplicação
checkAndCleanupAuthTokens().then(() => {
  console.log('🔐 Verificação de tokens de autenticação concluída');
  const root = createRoot(document.getElementById("root")!);
  root.render(<App />);
});

// Declarar tipos para window
declare global {
  interface Window {
    supabaseClient: typeof supabase;
    supabasePublicClient: typeof supabasePublic;
    supabase: typeof supabase; // Adicionado para compatibilidade
  }
}
