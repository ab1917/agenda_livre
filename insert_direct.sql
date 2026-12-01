-- Insert WhatsApp connections directly
INSERT INTO whatsapp_connection (
  instance_name,
  professional_id,
  professional_name,
  status,
  phone_number,
  phone_connected,
  last_connected_at,
  created_at,
  updated_at
) VALUES 
(
  'prof_87aebc36_62b9_4481_bb3b_4b997b8149b2',
  '87aebc36-62b9-4481-bb3b-4b997b8149b2',
  'Comercial Safetybr79',
  'connected',
  '557998575261',
  true,
  NOW(),
  NOW(),
  NOW()
),
(
  'prof_cfa132bd_c693_44ab_9ea0_f9bcb715cdcd',
  'cfa132bd-c693-44ab-9ea0-f9bcb715cdcd',
  'Abraão Silva',
  'connected',
  '557996117137',
  true,
  NOW(),
  NOW(),
  NOW()
)
ON CONFLICT (instance_name) DO UPDATE SET
  professional_name = EXCLUDED.professional_name,
  status = EXCLUDED.status,
  phone_number = EXCLUDED.phone_number,
  phone_connected = EXCLUDED.phone_connected,
  last_connected_at = EXCLUDED.last_connected_at,
  updated_at = EXCLUDED.updated_at;

-- Verify the insertion
SELECT instance_name, status, phone_number, professional_name, last_connected_at 
FROM whatsapp_connection 
WHERE instance_name IN (
  'prof_87aebc36_62b9_4481_bb3b_4b997b8149b2',
  'prof_cfa132bd_c693_44ab_9ea0_f9bcb715cdcd'
);