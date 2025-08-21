export interface Document {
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

export interface DocumentUploadResponse {
  id: number
  filename: string
  processing_status: string
  message: string
}

export interface ConflictUploadResponse {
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
