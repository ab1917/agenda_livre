import { supabase } from '@/integrations/supabase/client';

// Get environment variables in a way that works in both browser and Node
const getEnv = (key) => {
  if (typeof process !== 'undefined' && process.env) {
    return process.env[key]; // Node.js
  } else if (typeof import.meta !== 'undefined' && import.meta.env) {
    return import.meta.env[key]; // Vite
  }
  return null;
};

const SUPABASE_URL = getEnv('VITE_SUPABASE_URL') || getEnv('SUPABASE_URL');
const SUPABASE_ANON_KEY = getEnv('VITE_SUPABASE_ANON_KEY') || getEnv('SUPABASE_ANON_KEY');
const EVOLUTION_PROXY_URL = getEnv('VITE_EVOLUTION_PROXY_URL') || getEnv('EVOLUTION_PROXY_URL');

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.warn('Supabase environment variables not found. Only WhatsApp message sending will work if EVOLUTION_PROXY_URL is set.');
}

// Cliente HTTP personalizado para chamadas às Edge Functions
export const apiClient = {
  async post(url, data) {
    const { data: { session } } = await supabase.auth.getSession();
    
    const headers = {
      'Content-Type': 'application/json'
    };
    
    // Adiciona token de autenticação se disponível
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    } else {
      // Usa a chave anônima como fallback
      headers['Authorization'] = `Bearer ${SUPABASE_ANON_KEY}`;
    }
    
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(data)
    });
    
    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || 'Request failed');
    }
    
    return await response.json();
  }
};

// Função específica para enviar mensagens WhatsApp
export const sendWhatsAppMessage = async (message) => {
  try {
    const phone = message.phone.replace(/\D/g, "");
    if(phone.length < 10) throw new Error("Número de telefone inválido: "+message.phone);
    const formattedNumber = phone.startsWith("55") ? phone : `55${phone}`;
    
    const response = await fetch(`${EVOLUTION_PROXY_URL}/send-whatsapp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${SUPABASE_ANON_KEY}`
      },
      credentials: 'omit', 
      body: JSON.stringify({
        instanceId: message.instanceId || "default", 
        number: formattedNumber, 
        message: message.message, 
        isGroup: message.isGroup || false
      })
    });
    
    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || 'Request failed');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error sending WhatsApp message:', error);
    throw error;
  }
};
