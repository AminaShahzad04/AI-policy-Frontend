"use client"

import { Button } from "@/components/ui/button"
import { MessageSquarePlus, Sparkles } from "lucide-react"

interface NewChatProps {
  onNewChat: () => void
}

export function NewChat({ onNewChat }: NewChatProps) {
  return (
    <div className="p-4 space-y-4">
      <div className="text-center">
        <h3 className="font-medium mb-2">Start New Chat</h3>
        <p className="text-sm text-muted-foreground mb-6">Begin a fresh conversation with the Policy Query Assistant</p>
      </div>

      <div className="space-y-4">
        <Button onClick={onNewChat} className="w-full h-12 text-left justify-start gap-3" size="lg">
          <MessageSquarePlus className="h-5 w-5" />
          <div>
            <div className="font-medium">New Conversation</div>
            <div className="text-xs opacity-80">Start fresh with a new session</div>
          </div>
        </Button>

        <div className="border rounded-lg p-4 bg-muted/30">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium">Quick Tips</span>
          </div>
          <ul className="text-xs text-muted-foreground space-y-1">
            <li>• Ask specific questions about your policies</li>
            <li>• Reference document names for targeted searches</li>
            <li>• Use follow-up questions for clarification</li>
            <li>• Rate responses to improve accuracy</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
