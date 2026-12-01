// Set required environment variables
process.env.VITE_EVOLUTION_PROXY_URL = 'https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/evolution-proxy';
process.env.VITE_SUPABASE_URL = 'https://oujlbmfqsgwsxddgualz.supabase.co';
process.env.VITE_SUPABASE_ANON_KEY = 'your-actual-anon-key-here';

// Import after setting environment variables
import { sendWhatsAppMessage } from './utils/apiClient.js';

async function testWhatsAppMessage() {
  try {
    const result = await sendWhatsAppMessage({
      phone: "11999999999",
      message: "Test message from updated apiClient",
      instanceId: "default"
    });
    console.log("Message sent successfully:", result);
  } catch (error) {
    console.error("Failed to send message:", error);
  }
}

testWhatsAppMessage();
