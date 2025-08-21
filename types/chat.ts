export type MessageType = "user" | "assistant" | "error"

export type SourceRef = {
  filename: string
  page?: number
  snippet?: string
  documentId?: number
  content?: string
  metadata?: {
    document: string
    page: number
  }
}

export type AssistantMeta = {
  confidence: number
  classification: "positive" | "negative" | "neutral"
  tokens_used?: number
  response_time?: number
}

export type ChatMessage = {
  id: number
  type: MessageType
  content: string
  createdAt: string
  meta?: AssistantMeta
  source?: SourceRef
}

export type Document = {
  id: number
  title: string
  filename: string
  file_path: string
  file_size: number
  content_type: string
  owner_id: number
  processed: boolean
  processing_status: "pending" | "processing" | "completed" | "failed"
  error_message?: string
  chunk_count?: number
  created_at: string
  updated_at: string
}

export type Session = {
  id: string
  created_at: string
  updated_at: string
  message_count: number
  first_message?: string
}

export type ChatRequest = {
  question: string
  session_id?: string
}

export type ChatResponse = {
  session_id: string
  answer: string
  sources: SourceRef[]
  metadata: AssistantMeta
}

export type FeedbackRequest = {
  session_id: string
  message_id: number
  rating: number
  comment?: string
}

export type FeedbackResponse = {
  message: string
  feedback_id: number
}

export type DocumentUploadResponse = {
  id: number
  filename: string
  processing_status: string
  message: string
}

export type ConflictUploadResponse = {
  filename: string
  conflicts_detected: number
  message: string
  analysis: {
    total_conflicts: number
    conflict_details: Array<{
      section: string
      conflict_type: string
      description: string
      severity: "low" | "medium" | "high"
    }>
  }
}
