"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Send } from "lucide-react"

interface ComposerProps {
  onSubmit: (question: string) => void
}

export function Composer({ onSubmit }: ComposerProps) {
  const [question, setQuestion] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async () => {
    if (!question.trim() || isSubmitting) return

    setIsSubmitting(true)
    try {
      await onSubmit(question.trim())
      setQuestion("")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <div className="  w-full  max-w-4xl mx-auto flex  border-t bg-card  p-6 sticky bottom-0  mb-12 rounded-2xl shadow-md border border-green-600">
      <div className="inline-flex w-full   gap-3 ">
        <Textarea
          placeholder="Ask about policies..."
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={handleKeyDown}
          className="min-h-[60px] resize-none  border border-green-400 bg-gradient-to-br from-green-100/90 via-pink-50/85 to-blue-100/90 backdrop-blur-[2px]"
          disabled={isSubmitting}
        />
        <Button onClick={handleSubmit} disabled={!question.trim() || isSubmitting} size="lg" className=" border border-green-400 bg-gradient-to-br from-green-400 via-pink-300 to-blue-400 text-white px-6 shadow-md hover:opacity-90 ">
          <Send className="  h-4 w-4 " />
        </Button>
      </div>
    </div>
  )
}
