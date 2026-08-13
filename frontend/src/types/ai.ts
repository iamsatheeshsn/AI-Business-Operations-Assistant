export type AiMessage = {
  id: number
  role: 'user' | 'assistant' | 'system' | 'tool'
  content: string
  meta?: Record<string, unknown> | null
  created_at: string
}

export type AiConversation = {
  id: number
  title: string | null
  status: string
  messages?: AiMessage[]
  created_at: string
  updated_at: string
}

export type AiAction = {
  id: number
  action_type: string
  permission: string
  payload: {
    recipient_count?: number
    total_outstanding?: number
    currency?: string
    message_preview?: string
    recipients?: Array<{
      customer?: string
      whatsapp?: string
      invoice_numbers?: string[]
      balance_due?: number
    }>
    requires_approval?: boolean
  }
  status: string
  result?: {
    driver?: string
    sent?: number
    deliveries?: Array<Record<string, unknown>>
  } | null
  error?: string | null
  executed_at?: string | null
  conversation_id?: number | null
  approval?: {
    decision?: string | null
    note?: string | null
    decided_at?: string | null
    decided_by?: number | null
  } | null
  created_at: string
}

export type ChatCitation = {
  id: string
  document_id?: number
  document_title?: string
  document_type?: string
  access_level?: string
  chunk_index?: number
  score?: number
  excerpt?: string
}

export type ChatAgentInfo = {
  name: string
  label: string
  confidence: number
}

export type ChatResponse = {
  conversation: AiConversation
  user_message: AiMessage
  assistant_message: AiMessage
  intent: {
    intent: string
    tool: string | null
    confidence: number
    agents?: ChatAgentInfo[]
  }
  action: AiAction | null
  citations?: ChatCitation[]
  agents?: ChatAgentInfo[]
}
