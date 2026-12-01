<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;
use Exception;

/**
 * WhatsApp Instance Controller - Evolution API v2.3.0
 * 
 * Este controller demonstra como:
 * 1. Criar instâncias WhatsApp seguindo o processo da Evolution API v2.3.0
 * 2. Processar webhooks recebidos
 * 3. Gerenciar o ciclo de vida das instâncias
 */
class WhatsAppInstanceController extends Controller
{
    private $evolutionApiUrl;
    private $evolutionApiKey;
    private $webhookBaseUrl;
    
    public function __construct()
    {
        $this->evolutionApiUrl = config('services.evolution_api.url', 'https://evo.ab7digital.com.br');
        $this->evolutionApiKey = config('services.evolution_api.key');
        $this->webhookBaseUrl = config('app.url') . '/api/evolution-api/webhook';
    }
    
    /**
     * 1. CRIAR INSTÂNCIA WHATSAPP
     * 
     * POST /api/whatsapp/create-instance
     * 
     * Body:
     * {
     *   "professional_id": "uuid",
     *   "instance_name": "optional_custom_name"
     * }
     */
    public function createInstance(Request $request): JsonResponse
    {
        try {
            // Validar dados de entrada
            $validated = $request->validate([
                'professional_id' => 'required|uuid|exists:professionals,id',
                'instance_name' => 'nullable|string|max:100'
            ]);
            
            $professionalId = $validated['professional_id'];
            $instanceName = $validated['instance_name'] ?? 'prof_' . str_replace('-', '_', $professionalId);
            
            Log::info('🚀 Criando instância WhatsApp', [
                'professional_id' => $professionalId,
                'instance_name' => $instanceName
            ]);
            
            // Verificar se o profissional existe e obter dados
            $professional = DB::table('professionals')
                ->where('id', $professionalId)
                ->first();
            
            if (!$professional) {
                return response()->json([
                    'success' => false,
                    'message' => 'Profissional não encontrado'
                ], 404);
            }
            
            // Verificar se já existe uma instância para este profissional
            $existingInstance = DB::table('whatsapp_connection')
                ->where('professional_id', $professionalId)
                ->first();
            
            if ($existingInstance) {
                return response()->json([
                    'success' => false,
                    'message' => 'Já existe uma instância para este profissional',
                    'existing_instance' => $existingInstance->instance_name
                ], 409);
            }
            
            // PASSO 1: Criar instância na Evolution API
            $instanceCreated = $this->createEvolutionInstance($instanceName);
            
            if (!$instanceCreated['success']) {
                return response()->json($instanceCreated, 500);
            }
            
            // PASSO 2: Registrar webhook para a instância
            $webhookRegistered = $this->registerWebhook($instanceName);
            
            if (!$webhookRegistered['success']) {
                // Se falhar o webhook, tentar deletar a instância criada
                $this->deleteEvolutionInstance($instanceName);
                return response()->json($webhookRegistered, 500);
            }
            
            // PASSO 3: Salvar no banco de dados
            $webhookUrl = $this->webhookBaseUrl . '/' . $instanceName;
            
            DB::table('whatsapp_connection')->insert([
                'id' => \Illuminate\Support\Str::uuid(),
                'instance_name' => $instanceName,
                'professional_id' => $professionalId,
                'status' => 'qr_pending',
                'qr_code' => null,
                'phone_number' => null,
                'webhook_url' => $webhookUrl,
                'created_at' => now(),
                'updated_at' => now()
            ]);
            
            // PASSO 4: Atualizar webhook do profissional
            DB::table('professionals')
                ->where('id', $professionalId)
                ->update([
                    'webhook' => $webhookUrl,
                    'updated_at' => now()
                ]);
            
            Log::info('✅ Instância criada com sucesso', [
                'instance_name' => $instanceName,
                'webhook_url' => $webhookUrl
            ]);
            
            return response()->json([
                'success' => true,
                'message' => 'Instância WhatsApp criada com sucesso',
                'data' => [
                    'instance_name' => $instanceName,
                    'professional_id' => $professionalId,
                    'webhook_url' => $webhookUrl,
                    'status' => 'qr_pending',
                    'next_step' => 'Acesse o dashboard para escanear o QR Code'
                ]
            ]);
            
        } catch (Exception $e) {
            Log::error('❌ Erro ao criar instância WhatsApp', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Erro interno do servidor',
                'error' => $e->getMessage()
            ], 500);
        }
    }
    
    /**
     * Criar instância na Evolution API
     */
    private function createEvolutionInstance(string $instanceName): array
    {
        try {
            Log::info('📡 Criando instância na Evolution API', ['instance_name' => $instanceName]);
            
            $response = Http::withHeaders([
                'apikey' => $this->evolutionApiKey,
                'Content-Type' => 'application/json'
            ])->timeout(15)->post($this->evolutionApiUrl . '/instance/create', [
                'name' => $instanceName,
                'type' => 'whatsapp'
            ]);
            
            if ($response->successful()) {
                Log::info('✅ Instância criada na Evolution API', [
                    'instance_name' => $instanceName,
                    'response' => $response->json()
                ]);
                
                return [
                    'success' => true,
                    'data' => $response->json()
                ];
            } else {
                Log::error('❌ Falha ao criar instância na Evolution API', [
                    'instance_name' => $instanceName,
                    'status' => $response->status(),
                    'response' => $response->body()
                ]);
                
                return [
                    'success' => false,
                    'message' => 'Falha ao criar instância na Evolution API',
                    'error' => $response->json() ?? $response->body()
                ];
            }
            
        } catch (Exception $e) {
            Log::error('❌ Exceção ao criar instância na Evolution API', [
                'instance_name' => $instanceName,
                'error' => $e->getMessage()
            ]);
            
            return [
                'success' => false,
                'message' => 'Erro de comunicação com Evolution API',
                'error' => $e->getMessage()
            ];
        }
    }
    
    /**
     * Registrar webhook na Evolution API
     */
    private function registerWebhook(string $instanceName): array
    {
        try {
            Log::info('🔗 Registrando webhook na Evolution API', ['instance_name' => $instanceName]);
            
            $webhookUrl = $this->webhookBaseUrl . '/' . $instanceName;
            
            $response = Http::withHeaders([
                'apikey' => $this->evolutionApiKey,
                'Content-Type' => 'application/json'
            ])->timeout(10)->post($this->evolutionApiUrl . '/webhook/register/' . $instanceName, [
                'webhook' => $webhookUrl,
                'events' => [
                    'message',
                    'message_ack',
                    'media_uploaded',
                    'state_change',
                    'disconnected'
                ]
            ]);
            
            if ($response->successful()) {
                Log::info('✅ Webhook registrado na Evolution API', [
                    'instance_name' => $instanceName,
                    'webhook_url' => $webhookUrl,
                    'response' => $response->json()
                ]);
                
                return [
                    'success' => true,
                    'data' => $response->json()
                ];
            } else {
                Log::error('❌ Falha ao registrar webhook na Evolution API', [
                    'instance_name' => $instanceName,
                    'webhook_url' => $webhookUrl,
                    'status' => $response->status(),
                    'response' => $response->body()
                ]);
                
                return [
                    'success' => false,
                    'message' => 'Falha ao registrar webhook na Evolution API',
                    'error' => $response->json() ?? $response->body()
                ];
            }
            
        } catch (Exception $e) {
            Log::error('❌ Exceção ao registrar webhook na Evolution API', [
                'instance_name' => $instanceName,
                'error' => $e->getMessage()
            ]);
            
            return [
                'success' => false,
                'message' => 'Erro de comunicação com Evolution API',
                'error' => $e->getMessage()
            ];
        }
    }
    
    /**
     * 2. PROCESSAR WEBHOOKS DA EVOLUTION API
     * 
     * POST /api/evolution-api/webhook/{instanceName}
     */
    public function processWebhook(Request $request, string $instanceName): JsonResponse
    {
        try {
            $payload = $request->all();
            
            Log::info('📨 Webhook recebido', [
                'instance_name' => $instanceName,
                'payload' => $payload
            ]);
            
            // Validar payload básico
            if (!isset($payload['event']) || !isset($payload['data'])) {
                Log::warning('⚠️ Payload inválido - faltando event ou data', [
                    'instance_name' => $instanceName,
                    'payload' => $payload
                ]);
                
                return response()->json([
                    'success' => false,
                    'message' => 'Payload inválido'
                ], 400);
            }
            
            // Processar evento
            $this->processWebhookEvent($instanceName, $payload);
            
            return response()->json([
                'success' => true,
                'message' => 'Webhook processado com sucesso'
            ]);
            
        } catch (Exception $e) {
            Log::error('❌ Erro ao processar webhook', [
                'instance_name' => $instanceName,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Erro interno do servidor',
                'error' => $e->getMessage()
            ], 500);
        }
    }
    
    /**
     * Processar eventos do webhook
     */
    private function processWebhookEvent(string $instanceName, array $payload): void
    {
        $event = $payload['event'];
        $data = $payload['data'];
        
        Log::info("🔄 Processando evento: {$event}", [
            'instance_name' => $instanceName,
            'data' => $data
        ]);
        
        switch ($event) {
            case 'qrcode':
                $this->handleQRCodeEvent($instanceName, $data);
                break;
                
            case 'CONNECTION_UPDATE':
            case 'state_change':
                $this->handleConnectionUpdate($instanceName, $data);
                break;
                
            case 'message':
                $this->handleIncomingMessage($instanceName, $data);
                break;
                
            case 'message_ack':
                $this->handleMessageAck($instanceName, $data);
                break;
                
            case 'disconnected':
                $this->handleDisconnection($instanceName, $data);
                break;
                
            default:
                Log::info("ℹ️ Evento não tratado: {$event}", [
                    'instance_name' => $instanceName,
                    'data' => $data
                ]);
                $this->logAutomationEvent($instanceName, $event, 'info', "Evento não tratado: {$event}");
        }
    }
    
    /**
     * Tratar evento de QR Code
     */
    private function handleQRCodeEvent(string $instanceName, array $data): void
    {
        try {
            Log::info('📱 Processando QR Code', ['instance_name' => $instanceName]);
            
            $qrCode = $data['qrcode'] ?? $data['qr'] ?? null;
            
            if ($qrCode) {
                DB::table('whatsapp_connection')
                    ->where('instance_name', $instanceName)
                    ->update([
                        'status' => 'qr_ready',
                        'qr_code' => $qrCode,
                        'updated_at' => now()
                    ]);
                
                Log::info('✅ QR Code atualizado no banco', ['instance_name' => $instanceName]);
                $this->logAutomationEvent($instanceName, 'qrcode', 'success', 'QR Code gerado e salvo');
            }
            
        } catch (Exception $e) {
            Log::error('❌ Erro ao processar QR Code', [
                'instance_name' => $instanceName,
                'error' => $e->getMessage()
            ]);
            $this->logAutomationEvent($instanceName, 'qrcode', 'error', $e->getMessage());
        }
    }
    
    /**
     * Tratar atualização de conexão
     */
    private function handleConnectionUpdate(string $instanceName, array $data): void
    {
        try {
            Log::info('🔗 Processando atualização de conexão', [
                'instance_name' => $instanceName,
                'data' => $data
            ]);
            
            $status = 'unknown';
            $phoneNumber = null;
            
            // Mapear status da Evolution API para nosso sistema
            if (($data['state'] ?? '') === 'open' || ($data['status'] ?? '') === 'connected') {
                $status = 'connected';
                $phoneNumber = $data['phoneNumber'] ?? $data['phone'] ?? null;
            } elseif (($data['state'] ?? '') === 'close' || ($data['status'] ?? '') === 'disconnected') {
                $status = 'disconnected';
            } elseif (($data['state'] ?? '') === 'connecting') {
                $status = 'connecting';
            }
            
            // Atualizar no banco
            $updateData = [
                'status' => $status,
                'updated_at' => now()
            ];
            
            if ($phoneNumber) {
                $updateData['phone_number'] = $phoneNumber;
            }
            
            DB::table('whatsapp_connection')
                ->where('instance_name', $instanceName)
                ->update($updateData);
            
            Log::info("✅ Status atualizado para: {$status}", ['instance_name' => $instanceName]);
            $this->logAutomationEvent($instanceName, 'connection_update', 'success', "Status: {$status}");
            
        } catch (Exception $e) {
            Log::error('❌ Erro ao processar atualização de conexão', [
                'instance_name' => $instanceName,
                'error' => $e->getMessage()
            ]);
            $this->logAutomationEvent($instanceName, 'connection_update', 'error', $e->getMessage());
        }
    }
    
    /**
     * Tratar mensagem recebida
     */
    private function handleIncomingMessage(string $instanceName, array $data): void
    {
        try {
            Log::info('💬 Processando mensagem recebida', [
                'instance_name' => $instanceName,
                'message_data' => $data
            ]);
            
            // Extrair dados da mensagem
            $messageId = $data['key']['id'] ?? $data['id'] ?? null;
            $messageType = $data['messageType'] ?? 'text';
            $messageContent = $data['message']['conversation'] ?? $data['text'] ?? json_encode($data);
            
            // Salvar interação no banco
            DB::table('whatsapp_interactions')->insert([
                'id' => \Illuminate\Support\Str::uuid(),
                'message_id' => $messageId,
                'message_type' => $messageType,
                'message_content' => $messageContent,
                'response_action' => null,
                'processed' => false,
                'created_at' => now()
            ]);
            
            Log::info('✅ Mensagem salva no banco', ['instance_name' => $instanceName]);
            $this->logAutomationEvent($instanceName, 'message_received', 'success', 'Mensagem processada');
            
            // Aqui você pode adicionar lógica para resposta automática
            // $this->processAutoResponse($instanceName, $data);
            
        } catch (Exception $e) {
            Log::error('❌ Erro ao processar mensagem', [
                'instance_name' => $instanceName,
                'error' => $e->getMessage()
            ]);
            $this->logAutomationEvent($instanceName, 'message_received', 'error', $e->getMessage());
        }
    }
    
    /**
     * Tratar confirmação de mensagem
     */
    private function handleMessageAck(string $instanceName, array $data): void
    {
        try {
            Log::info('✓ Processando confirmação de mensagem', [
                'instance_name' => $instanceName,
                'ack_data' => $data
            ]);
            
            $ackStatus = $data['ack'] ?? $data['status'] ?? 'unknown';
            $this->logAutomationEvent($instanceName, 'message_ack', 'info', "Status: {$ackStatus}");
            
        } catch (Exception $e) {
            Log::error('❌ Erro ao processar confirmação', [
                'instance_name' => $instanceName,
                'error' => $e->getMessage()
            ]);
        }
    }
    
    /**
     * Tratar desconexão
     */
    private function handleDisconnection(string $instanceName, array $data): void
    {
        try {
            Log::info('🔌 Processando desconexão', ['instance_name' => $instanceName]);
            
            DB::table('whatsapp_connection')
                ->where('instance_name', $instanceName)
                ->update([
                    'status' => 'disconnected',
                    'updated_at' => now()
                ]);
            
            Log::info('✅ Desconexão registrada', ['instance_name' => $instanceName]);
            $this->logAutomationEvent($instanceName, 'disconnected', 'warning', 'Instância desconectada');
            
        } catch (Exception $e) {
            Log::error('❌ Erro ao processar desconexão', [
                'instance_name' => $instanceName,
                'error' => $e->getMessage()
            ]);
        }
    }
    
    /**
     * Registrar evento de automação
     */
    private function logAutomationEvent(string $instanceName, string $actionType, string $status, string $message): void
    {
        try {
            DB::table('automation_logs')->insert([
                'id' => \Illuminate\Support\Str::uuid(),
                'action_type' => $actionType,
                'status' => $status,
                'message_content' => $message,
                'created_at' => now()
            ]);
        } catch (Exception $e) {
            Log::error('❌ Erro ao registrar log de automação', [
                'instance_name' => $instanceName,
                'error' => $e->getMessage()
            ]);
        }
    }
    
    /**
     * Deletar instância da Evolution API
     */
    private function deleteEvolutionInstance(string $instanceName): bool
    {
        try {
            $response = Http::withHeaders([
                'apikey' => $this->evolutionApiKey
            ])->delete($this->evolutionApiUrl . '/instance/delete/' . $instanceName);
            
            return $response->successful();
        } catch (Exception $e) {
            Log::error('❌ Erro ao deletar instância da Evolution API', [
                'instance_name' => $instanceName,
                'error' => $e->getMessage()
            ]);
            return false;
        }
    }
    
    /**
     * 3. LISTAR INSTÂNCIAS
     * 
     * GET /api/whatsapp/instances
     */
    public function listInstances(): JsonResponse
    {
        try {
            $instances = DB::table('whatsapp_connection')
                ->join('professionals', 'whatsapp_connection.professional_id', '=', 'professionals.id')
                ->select(
                    'whatsapp_connection.*',
                    'professionals.name as professional_name',
                    'professionals.email as professional_email'
                )
                ->orderBy('whatsapp_connection.created_at', 'desc')
                ->get();
            
            return response()->json([
                'success' => true,
                'data' => $instances
            ]);
            
        } catch (Exception $e) {
            Log::error('❌ Erro ao listar instâncias', [
                'error' => $e->getMessage()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Erro ao listar instâncias',
                'error' => $e->getMessage()
            ], 500);
        }
    }
    
    /**
     * 4. DELETAR INSTÂNCIA
     * 
     * DELETE /api/whatsapp/instances/{instanceName}
     */
    public function deleteInstance(string $instanceName): JsonResponse
    {
        try {
            // Deletar da Evolution API
            $this->deleteEvolutionInstance($instanceName);
            
            // Deletar do banco
            $deleted = DB::table('whatsapp_connection')
                ->where('instance_name', $instanceName)
                ->delete();
            
            if ($deleted) {
                Log::info('✅ Instância deletada', ['instance_name' => $instanceName]);
                
                return response()->json([
                    'success' => true,
                    'message' => 'Instância deletada com sucesso'
                ]);
            } else {
                return response()->json([
                    'success' => false,
                    'message' => 'Instância não encontrada'
                ], 404);
            }
            
        } catch (Exception $e) {
            Log::error('❌ Erro ao deletar instância', [
                'instance_name' => $instanceName,
                'error' => $e->getMessage()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Erro ao deletar instância',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}