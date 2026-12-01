
// Network error handling utilities
export const handleSupabaseError = (error, context = '') => {
  console.error(`Supabase error in ${context}:`, error);
  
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
      const errorInfo = handleSupabaseError(error, `attempt ${attempt}`);
      
      if (errorInfo.shouldRetry && attempt < maxRetries) {
        console.log(`Retrying in ${delay}ms... (attempt ${attempt + 1}/${maxRetries})`);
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
  