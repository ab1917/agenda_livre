
// Network diagnostics for debugging
export const runNetworkDiagnostics = () => {
  console.log('🔍 Running network diagnostics...');
  
  // Check if we're in development mode
  const isDev = window.location.hostname === 'localhost';
  console.log('Environment:', isDev ? 'Development' : 'Production');
  
  // Check Supabase URL
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  console.log('Supabase URL:', supabaseUrl);
  
  // Check if we can reach the Supabase endpoint
  fetch(`${supabaseUrl}/rest/v1/`, {
    method: 'HEAD',
    headers: {
      'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY
    }
  })
  .then(response => {
    console.log('✅ Supabase endpoint reachable:', response.status);
  })
  .catch(error => {
    console.error('❌ Supabase endpoint unreachable:', error);
  });
  
  // Check browser network status
  if (navigator.onLine) {
    console.log('✅ Browser reports online status');
  } else {
    console.warn('⚠️ Browser reports offline status');
  }
  
  // Monitor network events
  window.addEventListener('online', () => {
    console.log('🌐 Network connection restored');
  });
  
  window.addEventListener('offline', () => {
    console.warn('📵 Network connection lost');
  });
};

// Call this in your main component to start diagnostics
// runNetworkDiagnostics();
  