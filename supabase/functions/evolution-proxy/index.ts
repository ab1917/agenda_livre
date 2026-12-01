import { corsHeaders } from '../_shared/cors.ts'

const EVOLUTION_API_URL = 'https://evo.ab7digital.com.br'
const EVOLUTION_API_KEY = Deno.env.get('EVOLUTION_API_KEY') || 'ODRlMTk3Y2YtY2VmMS00NzczLWFkYTAtODljM2ZmMDIxZTRj'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Extract the path after /evolution-proxy
    const url = new URL(req.url)
    // The path will be like /evolution-proxy/instance/create
    // We need to extract everything after the function name
    const pathParts = url.pathname.split('/evolution-proxy')
    const evolutionPath = pathParts[1] || '/'
    
    // Build target URL preserving query params
    const targetUrl = `${EVOLUTION_API_URL}${evolutionPath}${url.search}`
    
    console.log(`🔄 Proxying ${req.method} ${targetUrl}`)

    // Forward the request to Evolution API
    const body = req.method !== 'GET' && req.method !== 'HEAD' 
      ? await req.text() 
      : undefined

    const response = await fetch(targetUrl, {
      method: req.method,
      headers: {
        'Content-Type': 'application/json',
        'apikey': EVOLUTION_API_KEY,
      },
      body,
    })

    const responseText = await response.text()
    console.log(`✅ Response ${response.status} from Evolution API`)

    return new Response(responseText, {
      status: response.status,
      headers: {
        ...corsHeaders,
        'Content-Type': response.headers.get('Content-Type') || 'application/json',
      },
    })
  } catch (error) {
    console.error('❌ Proxy error:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )
  }
})
