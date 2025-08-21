"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Star } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface FeedbackFormProps {
  messageId: number
  sessionId: string
}

const STAR_LABELS = ["Very poor", "Poor", "Okay", "Good", "Excellent"]

// Map UI rating (1-5) to API rating (1-3)
function mapRatingToApi(uiRating: number): number {
  if (uiRating === 1) return 1
  if (uiRating === 2) return 2
  if (uiRating === 3) return 3
  if (uiRating === 4) return 4
  else return 5 // 5 maps to 5
}

export function FeedbackForm({ messageId, sessionId }: FeedbackFormProps) {
  const [rating, setRating] = useState(0)
  const [hoveredRating, setHoveredRating] = useState(0)
  const [comment, setComment] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const { toast } = useToast()

  const handleSubmit = async () => {
    if (rating === 0) {
      toast({
        title: "Rating required",
        description: "Please select a star rating",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch("/api/chat/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: sessionId,
          message_id: messageId,
          rating: mapRatingToApi(rating),
          comment: comment.trim(),
        }),
      })

      if (response.ok) {
        setIsSubmitted(true)
        toast({
          title: "Feedback recorded",
          description: "Thank you for your feedback!",
        })
      } else {
        throw new Error("Feedback submission failed")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to submit feedback. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isSubmitted) {
    return <div className="text-xs text-muted-foreground px-3">✓ Feedback submitted</div>
  }

  return (
    <div className="space-y-3 px-3">
      {/* Star rating */}
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            className="p-1 hover:scale-110 transition-transform"
            onMouseEnter={() => setHoveredRating(star)}
            onMouseLeave={() => setHoveredRating(0)}
            onClick={() => setRating(star)}
            title={STAR_LABELS[star - 1]}
          >
            <Star
              className={`h-4 w-4 ${
                star <= (hoveredRating || rating) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"
              }`}
            />
          </button>
        ))}
        {rating > 0 && <span className="text-xs text-muted-foreground ml-2">{STAR_LABELS[rating - 1]}</span>}
      </div>

      {/* Comment textarea */}
      <Textarea
        placeholder="Optional feedback..."
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        className="text-sm min-h-[60px] resize-none"
        disabled={isSubmitting}
      />

      {/* Submit button and mapping info */}
      <div className="flex items-center justify-between">
        <div className="text-xs text-muted-foreground">We store 1–5 internally</div>
        <Button size="sm" onClick={handleSubmit} disabled={isSubmitting || rating === 0}>
          {isSubmitting ? "Submitting..." : "Submit"}
        </Button>
      </div>
    </div>
  )
}
