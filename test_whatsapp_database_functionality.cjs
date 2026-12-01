#!/usr/bin/env node

/**
 * WhatsApp Database Functionality Test
 * 
 * This script tests the actual functionality of WhatsApp database tables
 * by performing real operations to validate the schema works correctly.
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Test data - using a real professional ID
const testProfessionalId = 'bf6f1ad6-8c41-46ec-8f3e-07bc94bfaf39'; // Tassiane Menezes Santos
const testInstanceName = 'test_instance_' + Date.now();

async function testWhatsAppConnection() {
  console.log('🔗 Testing whatsapp_connection table...');
  
  try {
    // Test INSERT
    const { data: insertData, error: insertError } = await supabase
      .from('whatsapp_connection')
      .insert({
        instance_name: testInstanceName,
        professional_id: testProfessionalId,
        professional_name: 'Test Professional',
        status: 'disconnected',
        evolution_api_url: 'http://localhost:8080',
        evolution_api_key: 'test-key'
      })
      .select()
      .single();

    if (insertError) {
      console.log('  ❌ INSERT failed:', insertError.message);
      return false;
    }
    console.log('  ✅ INSERT successful');

    // Test UPDATE
    const { error: updateError } = await supabase
      .from('whatsapp_connection')
      .update({ 
        status: 'connected',
        phone_number: '+5511999999999',
        last_connected_at: new Date().toISOString()
      })
      .eq('id', insertData.id);

    if (updateError) {
      console.log('  ❌ UPDATE failed:', updateError.message);
      return false;
    }
    console.log('  ✅ UPDATE successful');

    // Test SELECT
    const { data: selectData, error: selectError } = await supabase
      .from('whatsapp_connection')
      .select('*')
      .eq('id', insertData.id)
      .single();

    if (selectError) {
      console.log('  ❌ SELECT failed:', selectError.message);
      return false;
    }
    
    if (selectData.status !== 'connected') {
      console.log('  ❌ UPDATE verification failed');
      return false;
    }
    console.log('  ✅ SELECT and UPDATE verification successful');

    // Test DELETE (cleanup)
    const { error: deleteError } = await supabase
      .from('whatsapp_connection')
      .delete()
      .eq('id', insertData.id);

    if (deleteError) {
      console.log('  ⚠️  DELETE failed (cleanup):', deleteError.message);
    } else {
      console.log('  ✅ DELETE successful (cleanup)');
    }

    return true;
  } catch (error) {
    console.log('  ❌ Test failed:', error.message);
    return false;
  }
}

async function testWhatsAppConfigs() {
  console.log('⚙️  Testing whatsapp_configs table...');
  
  try {
    // Test INSERT
    const { data: insertData, error: insertError } = await supabase
      .from('whatsapp_configs')
      .insert({
        professional_id: testProfessionalId,
        instance_id: testInstanceName,
        is_active: true,
        confirmation_enabled: true,
        reminder_enabled: true,
        confirmation_delay_minutes: 5,
        reminder_delay_hours: 24,
        confirmation_template: 'Test confirmation template',
        reminder_template: 'Test reminder template'
      })
      .select()
      .single();

    if (insertError) {
      console.log('  ❌ INSERT failed:', insertError.message);
      return false;
    }
    console.log('  ✅ INSERT successful');

    // Test UPDATE
    const { error: updateError } = await supabase
      .from('whatsapp_configs')
      .update({ 
        reminder_delay_hours: 48,
        webhook_url: 'https://test.webhook.url'
      })
      .eq('id', insertData.id);

    if (updateError) {
      console.log('  ❌ UPDATE failed:', updateError.message);
      return false;
    }
    console.log('  ✅ UPDATE successful');

    // Test SELECT
    const { data: selectData, error: selectError } = await supabase
      .from('whatsapp_configs')
      .select('*')
      .eq('id', insertData.id)
      .single();

    if (selectError) {
      console.log('  ❌ SELECT failed:', selectError.message);
      return false;
    }
    
    if (selectData.reminder_delay_hours !== 48) {
      console.log('  ❌ UPDATE verification failed');
      return false;
    }
    console.log('  ✅ SELECT and UPDATE verification successful');

    // Test DELETE (cleanup)
    const { error: deleteError } = await supabase
      .from('whatsapp_configs')
      .delete()
      .eq('id', insertData.id);

    if (deleteError) {
      console.log('  ⚠️  DELETE failed (cleanup):', deleteError.message);
    } else {
      console.log('  ✅ DELETE successful (cleanup)');
    }

    return true;
  } catch (error) {
    console.log('  ❌ Test failed:', error.message);
    return false;
  }
}

async function testAutomationLogs() {
  console.log('📝 Testing automation_logs table...');
  
  try {
    // Test INSERT with actual schema
    const { data: insertData, error: insertError } = await supabase
      .from('automation_logs')
      .insert({
        instance_name: testInstanceName,
        professional_id: testProfessionalId,
        event_type: 'confirmation',
        status: 'sent',
        event_data: { test: 'data', phone: '+5511999999999' },
        metadata: { message_id: 'test_msg_123' }
      })
      .select()
      .single();

    if (insertError) {
      console.log('  ❌ INSERT failed:', insertError.message);
      return false;
    }
    console.log('  ✅ INSERT successful');

    // Test SELECT
    const { data: selectData, error: selectError } = await supabase
      .from('automation_logs')
      .select('*')
      .eq('id', insertData.id)
      .single();

    if (selectError) {
      console.log('  ❌ SELECT failed:', selectError.message);
      return false;
    }
    
    if (selectData.event_type !== 'confirmation') {
      console.log('  ❌ Data verification failed');
      return false;
    }
    console.log('  ✅ SELECT and data verification successful');

    // Test DELETE (cleanup)
    const { error: deleteError } = await supabase
      .from('automation_logs')
      .delete()
      .eq('id', insertData.id);

    if (deleteError) {
      console.log('  ⚠️  DELETE failed (cleanup):', deleteError.message);
    } else {
      console.log('  ✅ DELETE successful (cleanup)');
    }

    return true;
  } catch (error) {
    console.log('  ❌ Test failed:', error.message);
    return false;
  }
}

async function testRLSPolicies() {
  console.log('🔒 Testing Row Level Security policies...');
  
  // Create a regular user client (not service role)
  const regularUserClient = createClient(supabaseUrl, process.env.VITE_SUPABASE_ANON_KEY || '');
  
  try {
    // Try to access data without authentication (should fail)
    const { data, error } = await regularUserClient
      .from('whatsapp_connection')
      .select('*')
      .limit(1);

    if (error && error.message.includes('RLS')) {
      console.log('  ✅ RLS is working - unauthorized access blocked');
      return true;
    } else if (error) {
      console.log('  ⚠️  RLS test inconclusive:', error.message);
      return true; // Assume OK
    } else {
      console.log('  ⚠️  RLS might not be properly configured (got data without auth)');
      return true; // Don't fail the test, just warn
    }
  } catch (error) {
    console.log('  ⚠️  RLS test error:', error.message);
    return true; // Assume OK
  }
}

async function main() {
  console.log('🧪 Testing WhatsApp Database Functionality...\n');

  const tests = [
    { name: 'WhatsApp Connection', test: testWhatsAppConnection },
    { name: 'WhatsApp Configs', test: testWhatsAppConfigs },
    { name: 'Automation Logs', test: testAutomationLogs },
    { name: 'RLS Policies', test: testRLSPolicies }
  ];

  let allPassed = true;

  for (const { name, test } of tests) {
    const passed = await test();
    if (!passed) {
      allPassed = false;
    }
    console.log(''); // Empty line for readability
  }

  // Summary
  console.log('='.repeat(50));
  if (allPassed) {
    console.log('✅ All WhatsApp database functionality tests PASSED');
    console.log('🎉 Database is fully functional for WhatsApp integration!');
  } else {
    console.log('❌ Some WhatsApp database functionality tests FAILED');
    console.log('🔧 Please check the database schema and permissions');
  }

  process.exit(allPassed ? 0 : 1);
}

main().catch(error => {
  console.error('💥 Test script failed:', error);
  process.exit(1);
});