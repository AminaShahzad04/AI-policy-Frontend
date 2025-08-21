"use client"

import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { FeedbackForm } from "@/components/feedback-form"
import type { ChatMessage, SourceRef } from "@/types/chat"
import { FileText, ExternalLink } from "lucide-react"

interface AssistantCardProps {
  message: ChatMessage
  sessionId: string
  onSourceClick: (source: SourceRef) => void
}

// Helper function to normalize confidence
function to01(conf?: number) {
  if (conf == null) return 0.6
  return conf > 1 ? Math.min(1, Math.max(0, conf / 100)) : Math.min(1, Math.max(0, conf))
}

// Helper function to generate answer styles
function answerStyles(classification: "positive" | "negative" | "neutral", confidence?: number) {
  const c = to01(confidence)
  const minL = 10
  const maxL = 90
  const L = maxL - c * (maxL - minL) // 90 - c * 08
//  const L = 95 - c * 70 // 95..45
  const hues = { positive: 140, negative: 0, neutral: 38 }
  const h = hues[classification] ?? 38
 // const bg = `hsl(${h}, 80%, ${L}%)`
//  const border = `hsl(${h}, 80%, ${Math.max(30, L - 10)}%)`
  const s = 65 // saturation
  const bg = `hsl(${h}, ${s}%, ${L}%)`
  const border = `hsl(${h}, ${s}%, ${Math.max(minL - 10, L - 15)}%)`

  return { backgroundColor: bg, borderColor: border }
}

export function AssistantCard({ message, sessionId, onSourceClick }: AssistantCardProps) {
  const styles = message.meta ? answerStyles(message.meta.classification, message.meta.confidence) : undefined

  return (
    <div className="max-w-[80%] space-y-3">
      {/* Answer bubble */}
      <Card className="p-4 border-2" style={styles}>
        <p className="text-sm leading-relaxed">{message.content}</p>

        {/* Confidence indicator */}
        {message.meta && (
          <div className="mt-3 text-xs text-muted-foreground">
            Confidence: {Math.round(to01(message.meta.confidence) * 100)}% • Classification:{" "}
            {message.meta.classification}
          </div>
        )}
      </Card>

      {/* Source snippet */}
      {message.source ? (
        <Card className="p-3 border-l-4" style={{ borderLeftColor: styles?.borderColor }}>
          <div className="flex items-start gap-3">
            <FileText className="h-4 w-4 mt-0.5 text-muted-foreground" />
            <div className="flex-1 min-w-0">
              <div className="text-xs text-muted-foreground mb-1">
                {message.source.filename}
                {message.source.page && ` • Page ${message.source.page}`}
              </div>
              {message.source.snippet && (
                <p className="text-sm text-muted-foreground mb-2 line-clamp-3">"{message.source.snippet}"</p>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => onSourceClick(message.source!)}
                disabled={!message.source.documentId}
                className="text-xs"
              >
                <ExternalLink className="h-3 w-3 mr-1" />
                View full policy
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        <div className="text-xs text-muted-foreground px-3">No source provided</div>
      )}

      {/* Feedback form */}
      <FeedbackForm messageId={message.id} sessionId={sessionId} />
    </div>
  )
}
