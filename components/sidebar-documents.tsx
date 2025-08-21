"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Trash2 } from "lucide-react"
import type { Document } from "@/types/chat"
import { useToast } from "@/hooks/use-toast"

interface SidebarDocumentsProps {
  documentsMap: Map<string, number>
  onDocumentsMapUpdate: (map: Map<string, number>) => void
}

export function SidebarDocuments({ documentsMap, onDocumentsMapUpdate }: SidebarDocumentsProps) {
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()

  useEffect(() => {
    loadDocuments()
  }, [])

  const loadDocuments = async () => {
    try {
      const response = await fetch("/api/documents/")
      if (response.ok) {
        const data = await response.json()
        const docs = Array.isArray(data) ? data : data.documents || []
        setDocuments(docs)

        // Update filename -> id map
        const newMap = new Map<string, number>()
        docs.forEach((doc: Document) => {
          newMap.set(doc.filename, doc.id)
        })
        onDocumentsMapUpdate(newMap)
      } else {
        const errorData = await response.json()
        toast({
          title: "Error",
          description: errorData.error || "Could not load documents",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Failed to load documents:", error)
      toast({
        title: "Error",
        description: "Could not load documents",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (documentId: number) => {
    try {
      const response = await fetch(`/api/documents/${documentId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        const result = await response.json()
        toast({
          title: "Success",
          description: result.message || "Document deleted successfully",
        })
        loadDocuments() // Refresh the list
      } else {
        const errorData = await response.json()
        throw new Error(errorData.error || "Delete failed")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete document",
        variant: "destructive",
      })
    }
  }

  if (loading) {
    return (
      <div className="p-4">
        <h3 className="font-medium mb-3">Documents</h3>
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
      <h3 className="font-medium mb-3">Documents</h3>
      <ScrollArea className="h-[calc(100%-2rem)]">
        <div className="space-y-2">
          {documents.map((doc) => (
            <div key={doc.id} className="flex items-center gap-2 p-3 rounded-lg border bg-card">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium truncate">{doc.title || doc.filename}</div>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant={doc.processing_status === "completed" ? "default" : "secondary"} className="text-xs">
                    {doc.processing_status}
                  </Badge>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleDelete(doc.id)}
                className="text-destructive hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
          {documents.length === 0 && (
            <div className="text-sm text-muted-foreground text-center py-8">No documents uploaded</div>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
