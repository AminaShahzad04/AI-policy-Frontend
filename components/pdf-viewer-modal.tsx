"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ZoomIn, ZoomOut, ExternalLink, Search } from "lucide-react"
import type { Document } from "@/types/chat"

interface PdfViewerModalProps {
  isOpen: boolean
  documentId?: number
  snippet?: string
  page?: number
  onClose: () => void
}

export function PdfViewerModal({ isOpen, documentId, snippet, page, onClose }: PdfViewerModalProps) {
  const [document, setDocument] = useState<Document | null>(null)
  const [pdfUrl, setPdfUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen && documentId) {
      loadDocument()
    }
  }, [isOpen, documentId])

  const loadDocument = async () => {
    if (!documentId) return

    setLoading(true)
    setError(null)

    try {
      // Load document metadata
      const metaResponse = await fetch(`/api/documents/${documentId}`)
      if (metaResponse.ok) {
        const docData = await metaResponse.json()
        setDocument(docData)
      }

      // Try to load PDF
      const pdfResponse = await fetch(`/api/documents/${documentId}/download`)
      if (pdfResponse.ok) {
        const blob = await pdfResponse.blob()
        const url = URL.createObjectURL(blob)
        setPdfUrl(url)
      } else {
        setError("PDF download route unavailable")
      }
    } catch (err) {
      setError("Failed to load document")
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    if (pdfUrl) {
      URL.revokeObjectURL(pdfUrl)
      setPdfUrl(null)
    }
    setDocument(null)
    setError(null)
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-6xl h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-3">
            <span>{document?.title || document?.filename || "Document Viewer"}</span>
            {page && <Badge variant="outline">Page {page}</Badge>}
          </DialogTitle>
        </DialogHeader>

        {loading && (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading document...</p>
            </div>
          </div>
        )}

        {error && (
          <div className="flex-1 flex flex-col items-center justify-center space-y-4">
            <div className="text-center">
              <h3 className="text-lg font-medium mb-2">PDF Viewer Unavailable</h3>
              <p className="text-muted-foreground mb-4">{error}</p>

              {snippet && (
                <div className="max-w-2xl mx-auto p-4 bg-muted rounded-lg text-left">
                  <div className="flex items-center gap-2 mb-2">
                    <Search className="h-4 w-4" />
                    <span className="text-sm font-medium">Referenced Text:</span>
                  </div>
                  <p className="text-sm text-muted-foreground italic">"{snippet}"</p>
                </div>
              )}
            </div>
          </div>
        )}

        {pdfUrl && (
          <div className="flex-1 flex flex-col min-h-0">
            {/* PDF Controls */}
            <div className="flex items-center gap-2 p-2 border-b bg-muted/50">
              <Button variant="outline" size="sm">
                <ZoomOut className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm">
                <ZoomIn className="h-4 w-4" />
              </Button>
              {snippet && (
                <Button variant="outline" size="sm">
                  <Search className="h-4 w-4 mr-1" />
                  Find Text
                </Button>
              )}
              <Button variant="outline" size="sm" asChild>
                <a href={pdfUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4 mr-1" />
                  Open in New Tab
                </a>
              </Button>
            </div>

            {/* PDF Viewer */}
            <div className="flex-1 bg-muted/20">
              <iframe src={pdfUrl} className="w-full h-full border-0" title={document?.filename || "PDF Document"} />
            </div>

            {/* Snippet highlight info */}
            {snippet && (
              <div className="p-3 bg-muted/50 border-t">
                <div className="flex items-start gap-2">
                  <Search className="h-4 w-4 mt-0.5 text-muted-foreground" />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium mb-1">Highlighted Text:</div>
                    <p className="text-xs text-muted-foreground line-clamp-2">"{snippet}"</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
