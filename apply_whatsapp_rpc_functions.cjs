#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
require('dotenv').config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function applyRPCFunctions() {
  try {
    console.log('📝 Creating WhatsApp RPC functions...');
    
    // Function 1: check_whatsapp_connection
    const func1 = `
CREATE OR REPLACE FUNCTION check_whatsapp_connection(prof_id UUID)
RETURNS TABLE (
  status TEXT,
  phone_number TEXT,
  instance_name TEXT
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    wc.status,
    wc.phone_number,
    wc.instance_name
  FROM whatsapp_connection wc
  WHERE wc.professional_id = prof_id
    AND wc.status = 'connected';
END;
$$;`;

    console.log('Creating check_whatsapp_connection function...');
    const { error: error1 } = await supabase.rpc('exec_sql', { sql: func1 });
    if (error1) {
      console.error('Error:', error1.message);
    } else {
      console.log('✅ check_whatsapp_connection created');
    }

    // Function 2: get_whatsapp_status
    const func2 = `
CREATE OR REPLACE FUNCTION get_whatsapp_status(prof_id UUID)
RETURNS TABLE (
  status TEXT,
  phone_number TEXT,
  confirmation_enabled BOOLEAN,
  reminder_enabled BOOLEAN,
  is_active BOOLEAN
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    conn.status,
    conn.phone_number,
    COALESCE(conf.confirmation_enabled, false) as confirmation_enabled,
    COALESCE(conf.reminder_enabled, false) as reminder_enabled,
    COALESCE(conf.is_active, false) as is_active
  FROM whatsapp_connection conn
  LEFT JOIN whatsapp_configs conf ON conf.professional_id = conn.professional_id
  WHERE conn.professional_id = prof_id;
END;
$$;`;

    console.log('Creating get_whatsapp_status function...');
    const { error: error2 } = await supabase.rpc('exec_sql', { sql: func2 });
    if (error2) {
      console.error('Error:', error2.message);
    } else {
      console.log('✅ get_whatsapp_status created');
    }

    // Function 3: check_whatsapp_reminder_config
    const func3 = `
CREATE OR REPLACE FUNCTION check_whatsapp_reminder_config(prof_id UUID)
RETURNS TABLE (
  reminder_enabled BOOLEAN,
  is_active BOOLEAN
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    wc.reminder_enabled,
    wc.is_active
  FROM whatsapp_configs wc
  WHERE wc.professional_id = prof_id
    AND wc.is_active = true
    AND wc.reminder_enabled = true;
END;
$$;`;

    console.log('Creating check_whatsapp_reminder_config function...');
    const { error: error3 } = await supabase.rpc('exec_sql', { sql: func3 });
    if (error3) {
      console.error('Error:', error3.message);
    } else {
      console.log('✅ check_whatsapp_reminder_config created');
    }

    console.log('🎉 WhatsApp RPC functions setup complete!');
    
  } catch (error) {
    console.error('❌ Error creating RPC functions:', error.message);
  }
}

applyRPCFunctions();