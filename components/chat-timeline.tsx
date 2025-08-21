"use client"

import { ScrollArea } from "@/components/ui/scroll-area"
import { AssistantCard } from "@/components/assistant-card"
import type { ChatMessage, SourceRef } from "@/types/chat"
import { useEffect, useRef } from "react"

interface ChatTimelineProps {
  messages: ChatMessage[]
  sessionId: string
  onSourceClick: (source: SourceRef) => void
}

export function ChatTimeline({ messages, sessionId, onSourceClick }: ChatTimelineProps) {
  const scrollRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground">
        <div className="text-center">
          <h3 className="text-lg font-medium mb-2">Ask your first question</h3>
          <p className="text-sm">Start by asking about policies or documents</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 p-4 overflow-y-auto" ref={scrollRef}>
      <div className="max-w-4xl mx-auto space-y-6">
        {messages.map((message) => (
          <div key={message.id} className={`flex ${message.type === "user" ? "justify-end" : "justify-start"}`}>
            {message.type === "user" ? (
              <div className="max-w-[80%] bg-primary  rounded-2xl px-4 py-3 bg-white shadow-md">
                <p className="text-sm">{message.content}</p>
              </div>
            ) : message.type === "error" ? (
              <div className="max-w-[80%] bg-destructive/10 border border-destructive/20 text-destructive rounded-2xl px-4 py-3">
                <p className="text-sm">{message.content}</p>
              </div>
            ) : (
              <AssistantCard message={message} sessionId={sessionId} onSourceClick={onSourceClick} />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
