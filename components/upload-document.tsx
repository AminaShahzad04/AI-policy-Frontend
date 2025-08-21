"use client"

import type React from "react"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { Upload, FileText, CheckCircle, AlertCircle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface UploadDocumentProps {
  onUploadComplete?: () => void
}

export function UploadDocument({ onUploadComplete }: UploadDocumentProps) {
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadStatus, setUploadStatus] = useState<"idle" | "uploading" | "success" | "error">("idle")
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { toast } = useToast()

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Validate file type
    if (file.type !== "application/pdf") {
      toast({
        title: "Invalid file type",
        description: "Please select a PDF file",
        variant: "destructive",
      })
      return
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please select a file smaller than 10MB",
        variant: "destructive",
      })
      return
    }

    await uploadFile(file)
  }

  const uploadFile = async (file: File) => {
    setUploading(true)
    setUploadStatus("uploading")
    setUploadProgress(0)

    try {
      const formData = new FormData()
      formData.append("file", file)

      const response = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Upload failed")
      }

      const result = await response.json()

      setUploadProgress(100)
      setUploadStatus("success")

      toast({
        title: "Upload successful",
        description: `${result.filename} has been uploaded. Status: ${result.processing_status}`,
      })

      // Reset form after success
      setTimeout(() => {
        setUploadStatus("idle")
        setUploadProgress(0)
        if (fileInputRef.current) {
          fileInputRef.current.value = ""
        }
        onUploadComplete?.()
      }, 2000)
    } catch (error) {
      setUploadStatus("error")
      toast({
        title: "Upload failed",
        description:
          error instanceof Error ? error.message : "There was an error uploading your document. Please try again.",
        variant: "destructive",
      })
    } finally {
      setUploading(false)
    }
  }

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault()
  }

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault()
    const file = event.dataTransfer.files[0]
    if (file) {
      const fakeEvent = {
    target: { files: [file] },
  } as unknown as React.ChangeEvent<HTMLInputElement>

  handleFileSelect(fakeEvent)
    }
  }

  return (
    <div className="p-4 space-y-4">
      <div className="text-center">
        <h3 className="font-medium mb-2">Upload Document</h3>
        <p className="text-sm text-muted-foreground mb-4">Upload PDF documents to query against</p>
      </div>

      <div
        className={`
          border-2 border-dashed rounded-lg p-6 text-center transition-colors
          ${
            uploadStatus === "success"
              ? "border-green-300 bg-green-50"
              : uploadStatus === "error"
                ? "border-red-300 bg-red-50"
                : "border-muted-foreground/25 hover:border-muted-foreground/50"
          }
        `}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        {uploadStatus === "idle" && (
          <>
            <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
            <p className="text-sm text-muted-foreground mb-2">Drag and drop a PDF file here, or click to select</p>
            <Button variant="outline" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
              <FileText className="h-4 w-4 mr-2" />
              Select PDF File
            </Button>
          </>
        )}

        {uploadStatus === "uploading" && (
          <>
            <div className="animate-spin h-8 w-8 mx-auto mb-2 border-2 border-primary border-t-transparent rounded-full" />
            <p className="text-sm mb-2">Uploading document...</p>
            <Progress value={uploadProgress} className="w-full max-w-xs mx-auto" />
          </>
        )}

        {uploadStatus === "success" && (
          <>
            <CheckCircle className="h-8 w-8 mx-auto mb-2 text-green-600" />
            <p className="text-sm text-green-700">Document uploaded successfully!</p>
          </>
        )}

        {uploadStatus === "error" && (
          <>
            <AlertCircle className="h-8 w-8 mx-auto mb-2 text-red-600" />
            <p className="text-sm text-red-700 mb-2">Upload failed</p>
            <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
              Try Again
            </Button>
          </>
        )}
      </div>

      <Input ref={fileInputRef} type="file" accept=".pdf" onChange={handleFileSelect} className="hidden" />

      <div className="text-xs text-muted-foreground">
        <p>• Only PDF files are supported</p>
        <p>• Maximum file size: 10MB</p>
        <p>• Documents will be processed automatically</p>
      </div>
    </div>
  )
}
