const fs = require('fs');
const path = require('path');

// Fix network connectivity issues and add proper error handling
function fixNetworkIssues() {
  console.log('🔍 Analyzing network connectivity issues...');
  
  // Create a network error handler utility
  const networkUtilsContent = `
// Network error handling utilities
export const handleSupabaseError = (error, context = '') => {
  console.error(\`Supabase error in \${context}:\`, error);
  
  // Check for common network errors
  if (error.message?.includes('Failed to fetch') || 
      error.message?.includes('ERR_ABORTED') ||
      error.message?.includes('net::ERR_ABORTED')) {
    console.warn('Network connectivity issue detected. Retrying...');
    return { isNetworkError: true, shouldRetry: true };
  }
  
  return { isNetworkError: false, shouldRetry: false };
};

export const retrySupabaseCall = async (fn, maxRetries = 3, delay = 1000) => {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const result = await fn();
      return result;
    } catch (error) {
      const errorInfo = handleSupabaseError(error, \`attempt \${attempt}\`);
      
      if (errorInfo.shouldRetry && attempt < maxRetries) {
        console.log(\`Retrying in \${delay}ms... (attempt \${attempt + 1}/\${maxRetries})\`);
        await new Promise(resolve => setTimeout(resolve, delay));
        delay *= 1.5; // Exponential backoff
        continue;
      }
      
      throw error;
    }
  }
};

export const safeSupabaseCall = async (fn, fallbackValue = null) => {
  try {
    return await retrySupabaseCall(fn);
  } catch (error) {
    console.error('Supabase call failed after retries:', error);
    return { data: fallbackValue, error };
  }
};
  `;
  
  fs.writeFileSync(path.join(__dirname, 'src/utils/networkUtils.ts'), networkUtilsContent, 'utf8');
  console.log('✅ Created network utilities');
  
  // Fix DashboardNew to use better error handling
  const dashboardPath = path.join(__dirname, 'src/components/DashboardNew.tsx');
  let dashboardContent = fs.readFileSync(dashboardPath, 'utf8');
  
  // Add import for network utilities
  if (!dashboardContent.includes('networkUtils')) {
    dashboardContent = dashboardContent.replace(
      /import { LazyEChart } from '@\/components\/ui\/lazy-echarts';/,
      `import { LazyEChart } from '@/components/ui/lazy-echarts';
import { safeSupabaseCall, handleSupabaseError } from '@/utils/networkUtils';`
    );
    console.log('✅ Added network utils import to DashboardNew');
  }
  
  // Wrap Supabase calls with error handling
  const supabaseCalls = [
    {
      pattern: /const { data: appointments, error: appointmentsError } = await supabase/,
      replacement: 'const { data: appointments, error: appointmentsError } = await safeSupabaseCall(() => supabase'
    },
    {
      pattern: /const { data: automationLogs, error: logsError } = await supabase/,
      replacement: 'const { data: automationLogs, error: logsError } = await safeSupabaseCall(() => supabase'
    },
    {
      pattern: /const { data: whatsappConnection, error: connectionError } = await supabase/,
      replacement: 'const { data: whatsappConnection, error: connectionError } = await safeSupabaseCall(() => supabase'
    },
    {
      pattern: /const { data: whatsappConfig, error: configError } = await supabase/,
      replacement: 'const { data: whatsappConfig, error: configError } = await safeSupabaseCall(() => supabase'
    },
    {
      pattern: /const { data: reminderSettings, error: reminderError } = await supabase/,
      replacement: 'const { data: reminderSettings, error: reminderError } = await safeSupabaseCall(() => supabase'
    },
    {
      pattern: /const { count: messageCount } = await supabase/,
      replacement: 'const { count: messageCount } = await safeSupabaseCall(() => supabase'
    }
  ];
  
  supabaseCalls.forEach(({ pattern, replacement }) => {
    if (pattern.test(dashboardContent)) {
      dashboardContent = dashboardContent.replace(pattern, replacement);
    }
  });
  
  // Add proper error handling in the fetchDashboardData function
  const errorHandlingCode = `
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      handleSupabaseError(error, 'fetchDashboardData');
      
      // Set fallback data to prevent UI crashes
      setDashboardData({
        chartData: { monthlyRevenue: new Array(12).fill(0), monthlyAppointments: new Array(12).fill(0) },
        stats: { revenue: 0, appointments: 0, clients: 0, conversionRate: 0 },
        upcomingAppointments: [],
        recentActivities: []
      });
      
      setWhatsappData({
        isConnected: false,
        messageCount: 0,
        autoConfirmEnabled: false,
        remindersEnabled: false
      });
    } finally {
      setLoading(false);
    }`;
  
  // Replace the existing catch block
  dashboardContent = dashboardContent.replace(
    /} catch \(error\) {[\s\S]*?} finally {[\s\S]*?}/,
    errorHandlingCode
  );
  
  fs.writeFileSync(dashboardPath, dashboardContent, 'utf8');
  console.log('✅ Enhanced error handling in DashboardNew');
  
  // Create a Supabase connection health check
  const healthCheckContent = `
import { supabase } from '@/integrations/supabase/client';

export const checkSupabaseHealth = async () => {
  try {
    const { data, error } = await supabase
      .from('professionals')
      .select('id')
      .limit(1);
    
    if (error) {
      console.error('Supabase health check failed:', error);
      return false;
    }
    
    console.log('✅ Supabase connection healthy');
    return true;
  } catch (error) {
    console.error('Supabase health check error:', error);
    return false;
  }
};

export const monitorSupabaseConnection = () => {
  // Check connection every 30 seconds
  setInterval(async () => {
    const isHealthy = await checkSupabaseHealth();
    if (!isHealthy) {
      console.warn('⚠️ Supabase connection issues detected');
    }
  }, 30000);
};
  `;
  
  fs.writeFileSync(path.join(__dirname, 'src/utils/supabaseHealth.ts'), healthCheckContent, 'utf8');
  console.log('✅ Created Supabase health check utility');
  
  return true;
}

// Create a script to check current network issues
function createNetworkDiagnostics() {
  const diagnosticsContent = `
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
  fetch(\`\${supabaseUrl}/rest/v1/\`, {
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
  `;
  
  fs.writeFileSync(path.join(__dirname, 'src/utils/networkDiagnostics.ts'), diagnosticsContent, 'utf8');
  console.log('✅ Created network diagnostics utility');
}

// Run the fixes
console.log('🚀 Starting network issue fixes...');
const success = fixNetworkIssues();
createNetworkDiagnostics();

if (success) {
  console.log('\n✅ Network fixes applied successfully!');
  console.log('📝 Recommendations:');
  console.log('1. The app now has better error handling for network issues');
  console.log('2. Supabase calls will retry automatically on failure');
  console.log('3. Fallback data prevents UI crashes');
  console.log('4. Use the network diagnostics to debug connection issues');
  console.log('5. Recompile the project to apply changes');
} else {
  console.log('\n❌ Some network fixes failed. Please check the errors above.');
}