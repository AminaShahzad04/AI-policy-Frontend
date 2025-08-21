"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import type { Session } from "@/types/chat"
import { formatDistanceToNow } from "date-fns"

interface SidebarSessionsProps {
  currentSessionId: string
  onSessionSelect: (sessionId: string) => void
}

export function SidebarSessions({ currentSessionId, onSessionSelect }: SidebarSessionsProps) {
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadSessions()
  }, [])

  const loadSessions = async () => {
    try {
      const response = await fetch("/api/chat/sessions")
      if (response.ok) {
        const data = await response.json()
        const transformedSessions =
          data.sessions?.map((session: any) => ({
            id: session.session_id,
            created_at: session.created_at,
            updated_at: session.updated_at || session.created_at,
            message_count: session.message_count,
            first_message: session.first_message,
          })) || []
        setSessions(transformedSessions)
      }
    } catch (error) {
      console.error("Failed to load sessions:", error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="p-4">
        <h3 className="font-medium mb-3">Sessions</h3>
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="p-4">
      <h3 className="font-medium mb-3">Sessions</h3>
      <ScrollArea className="h-[calc(100%-2rem)]">
        <div className="space-y-2">
          {sessions.map((session) => (
            <Button
              key={session.id}
              variant={session.id === currentSessionId ? "secondary" : "ghost"}
              className="w-full justify-start h-auto p-3 text-left"
              onClick={() => onSessionSelect(session.id)}
            >
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium truncate">{session.first_message || "New conversation"}</div>
                <div className="text-xs text-muted-foreground mt-1">
                  {session.message_count} messages •{" "}
                  {formatDistanceToNow(new Date(session.updated_at), { addSuffix: true })}
                </div>
              </div>
            </Button>
          ))}
          {sessions.length === 0 && (
            <div className="text-sm text-muted-foreground text-center py-8">No sessions yet</div>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
