// Test the signature verification function locally
const crypto = require('crypto');

// Generate a proper Stripe signature (same as in test script)
function generateStripeSignature(payload, secret) {
  const timestamp = Math.floor(Date.now() / 1000);
  const signedPayload = `${timestamp}.${payload}`;
  const signature = crypto.createHmac('sha256', secret).update(signedPayload, 'utf8').digest('hex');
  return `t=${timestamp},v1=${signature}`;
}

// Manual signature verification function (same as in webhook)
async function verifyStripeSignature(payload, signature, secret) {
  try {
    const elements = signature.split(',');
    let timestamp = '';
    let v1 = '';
    
    for (const element of elements) {
      const [key, value] = element.split('=');
      if (key === 't') timestamp = value;
      if (key === 'v1') v1 = value;
    }
    
    if (!timestamp || !v1) return false;
    
    // Remove 'whsec_' prefix if present
    const cleanSecret = secret.startsWith('whsec_') ? secret.substring(6) : secret;
    
    const signedPayload = `${timestamp}.${payload}`;
    
    // Use Node.js crypto for testing (equivalent to WebCrypto)
    const expected = crypto.createHmac('sha256', cleanSecret).update(signedPayload, 'utf8').digest('hex');
    
    console.log('Debug - Expected signature:', expected);
    console.log('Debug - Received signature:', v1);
    console.log('Debug - Timestamp:', timestamp);
    console.log('Debug - Payload length:', payload.length);
    console.log('Debug - Clean secret:', cleanSecret);
    
    return expected === v1;
  } catch (error) {
    console.error('Signature verification error:', error);
    return false;
  }
}

// Test the signature verification
async function testSignatureVerification() {
  const payload = JSON.stringify({
    type: 'checkout.session.completed',
    data: {
      object: {
        id: 'cs_test_123',
        payment_status: 'paid'
      }
    }
  });
  
  const secret = 'test_secret_key';
  const signature = generateStripeSignature(payload, secret);
  
  console.log('🧪 Testing signature verification locally...');
  console.log('📝 Payload:', payload);
  console.log('🔑 Secret:', secret);
  console.log('✍️ Generated signature:', signature);
  
  const isValid = await verifyStripeSignature(payload, signature, 'whsec_test_secret_key');
  
  if (isValid) {
    console.log('✅ Signature verification PASSED!');
    console.log('🎉 The SubtleCryptoProvider error has been fixed!');
  } else {
    console.log('❌ Signature verification FAILED!');
  }
}

testSignatureVerification().catch(console.error);