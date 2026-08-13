export type KnowledgeDocument = {
  id: number
  title: string
  document_type: string
  access_level: string
  original_name: string
  mime_type: string | null
  size_bytes: number
  status: string
  chunk_count: number
  error: string | null
  version: number
  created_at: string
}

export type Citation = {
  id: string
  document_id?: number
  document_title?: string
  document_type?: string
  access_level?: string
  chunk_index?: number
  score?: number
  excerpt?: string
}
