"use client"

import { useState, useEffect } from "react"
import { SidebarSessions } from "@/components/sidebar-sessions"
import { SidebarDocuments } from "@/components/sidebar-documents"
import { UploadDocument } from "@/components/upload-document"
import { NewChat } from "@/components/new-chat"
import { ChatTimeline } from "@/components/chat-timeline"
import { Composer } from "@/components/composer"
import { PdfViewerModal } from "@/components/pdf-viewer-modal"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Menu, X, MessageSquare, FileText, Upload, Plus } from "lucide-react"
import type { ChatMessage, SourceRef } from "@/types/chat"
import { v4 as uuidv4 } from "uuid"

export default function PolicyQueryAssistant() {
  const [sessionId, setSessionId] = useState<string>("")
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [activeTab, setActiveTab] = useState("sessions")
  const [pdfModal, setPdfModal] = useState<{
    isOpen: boolean
    documentId?: number
    snippet?: string
    page?: number
  }>({ isOpen: false })
  const [documentsMap, setDocumentsMap] = useState<Map<string, number>>(new Map())

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    const urlSessionId = urlParams.get("session_id")

    if (urlSessionId) {
      setSessionId(urlSessionId)
      localStorage.setItem("policy_session_id", urlSessionId)
    } else {
      const storedSessionId = localStorage.getItem("policy_session_id")
      if (storedSessionId) {
        setSessionId(storedSessionId)
      } else {
        const newSessionId = uuidv4()
        setSessionId(newSessionId)
        localStorage.setItem("policy_session_id", newSessionId)
      }
    }
  }, [])

  useEffect(() => {
    if (sessionId) {
      loadSessionHistory(sessionId)
    }
  }, [sessionId])

  const loadSessionHistory = async (sessionId: string) => {
    try {
      const response = await fetch(`/api/chat/history/${sessionId}`)
      if (response.ok) {
        const history = await response.json()
        const transformedMessages: ChatMessage[] =
          history.messages?.map((msg: any, index: number) => ({
            id: index,
            type: msg.type,
            content: msg.content,
            createdAt: msg.timestamp || new Date().toISOString(),
            meta: msg.metadata?.rag_metadata
              ? {
                  confidence: msg.metadata.rag_metadata.confidence || 0.6,
                  classification: msg.metadata.rag_metadata.classification || "neutral",
                  tokens_used: msg.metadata.rag_metadata.tokens_used,
                  response_time: msg.metadata.response_time,
                }
              : undefined,
            source: msg.metadata?.sources?.[0]
              ? {
                  filename: msg.metadata.sources[0].metadata?.document || msg.metadata.sources[0].filename,
                  page: msg.metadata.sources[0].metadata?.page || msg.metadata.sources[0].page,
                  snippet: msg.metadata.sources[0].content || msg.metadata.sources[0].snippet,
                  documentId: documentsMap.get(
                    msg.metadata.sources[0].metadata?.document || msg.metadata.sources[0].filename,
                  ),
                }
              : undefined,
          })) || []
        setMessages(transformedMessages)
      }
    } catch (error) {
      console.error("Failed to load session history:", error)
    }
  }

  const handleSessionSelect = (newSessionId: string) => {
    setSessionId(newSessionId)
    localStorage.setItem("policy_session_id", newSessionId)
    setSidebarOpen(false)
  }

  const handleSourceClick = (source: SourceRef) => {
    if (source.documentId) {
      setPdfModal({
        isOpen: true,
        documentId: source.documentId,
        snippet: source.snippet,
        page: source.page,
      })
    }
  }

  const handleAskQuestion = async (question: string) => {
    const userMessage: ChatMessage = {
      id: Date.now(),
      type: "user",
      content: question,
      createdAt: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, userMessage])

    try {
      const response = await fetch("/api/chat/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, session_id: sessionId }),
      })

      if (!response.ok) {
        throw new Error("Failed to get response")
      }

      const data = await response.json()

      if (data.session_id && data.session_id !== sessionId) {
        setSessionId(data.session_id)
        localStorage.setItem("policy_session_id", data.session_id)
      }

      const assistantMessage: ChatMessage = {
        id: Date.now() + 1,
        type: "assistant",
        content: data.answer,
        createdAt: new Date().toISOString(),
        meta: {
          confidence: data.metadata?.confidence || 0.6,
          classification: data.metadata?.classification || "neutral",
          tokens_used: data.metadata?.tokens_used,
          response_time: data.metadata?.response_time,
        },
        source: data.sources?.[0]
          ? {
              filename: data.sources[0].metadata?.document || data.sources[0].filename,
              page: data.sources[0].metadata?.page || data.sources[0].page,
              snippet: data.sources[0].content || data.sources[0].snippet,
              documentId: documentsMap.get(data.sources[0].metadata?.document || data.sources[0].filename),
            }
          : undefined,
      }

      setMessages((prev) => [...prev, assistantMessage])
    } catch (error) {
      const errorMessage: ChatMessage = {
        id: Date.now() + 1,
        type: "error",
        content: "Sorry, I encountered an error processing your question. Please try again.",
        createdAt: new Date().toISOString(),
      }
      setMessages((prev) => [...prev, errorMessage])
    }
  }

  const handleNewChat = () => {
    const newSessionId = uuidv4()
    setSessionId(newSessionId)
    setMessages([])
    localStorage.setItem("policy_session_id", newSessionId)
    setSidebarOpen(false)
    setActiveTab("sessions")
  }

  const handleUploadComplete = () => {
    setActiveTab("documents")
  }

  const renderMainContent = () => {
    switch (activeTab) {
      case "upload":
        return (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="w-full max-w-2xl">
              <UploadDocument onUploadComplete={handleUploadComplete} />
            </div>
          </div>
        )
      case "documents":
        return (
          <div className="flex-1 p-6">
            <h2 className="text-2xl font-semibold mb-6">Document Library</h2>
            <SidebarDocuments documentsMap={documentsMap} onDocumentsMapUpdate={setDocumentsMap} />
          </div>
        )
      case "new-chat":
        return (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="w-full max-w-2xl">
              <NewChat onNewChat={handleNewChat} />
            </div>
          </div>
        )
      case "sessions":
      default:
        return (
          <div className="flex-1 flex flex-col min-h-0">
            <ChatTimeline messages={messages} sessionId={sessionId} onSourceClick={handleSourceClick} />
            <Composer onSubmit={handleAskQuestion} />
          </div>
        )
    }
  }

  return (
    <div className="flex h-screen bg-background overflow-hidden bg-gradient-to-br from-green-200/90 via-pink-100/85 to-blue-200/90 "
>

      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <div
        className={`
          bg-red-50 border border-green-600 rounded-3xl
      
        fixed lg:relative inset-y-0 left-0 z-50 w-80 bg-card border-r
        transform transition-transform duration-200 ease-in-out
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
      `}
      >
        <div className="flex items-center justify-between p-4 ">
<></>
          <Button variant="ghost" size="sm" className="lg:hidden " onClick={() => setSidebarOpen(false)}>
            <X className="h-4 w-4 " />
          </Button>
        </div>

        <div className="h-[calc(100%-4rem)] w-[95%] mx-auto ml-0 ">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col ">
            <TabsList className="grid w-full grid-cols-4 m-2 border border-green-400 bg-gradient-to-br from-green-200 via-pink-200 to-blue-200 text-white  shadow-md hover:opacity-90 opacity-100">
              <TabsTrigger value="sessions" className="text-xs  data-[state=active]:bg-green-100">
                <MessageSquare className="h-3 w-3 mr-1" />
                Chats
              </TabsTrigger>
              <TabsTrigger value="documents" className="text-xs data-[state=active]:bg-green-100">
                <FileText className="h-3 w-3 mr-1" />
                Docs
              </TabsTrigger>
              <TabsTrigger value="upload" className="text-xs data-[state=active]:bg-green-100">
                <Upload className="h-3 w-3 mr-1" />
                Upload
              </TabsTrigger>
              <TabsTrigger value="new-chat" className="text-xs data-[state=active]:bg-green-100">
                <Plus className="h-3 w-3 mr-1" />
                New
              </TabsTrigger>
            </TabsList>

            <div className="flex-1 overflow-hidden">
              {activeTab === "sessions" && (
                <SidebarSessions currentSessionId={sessionId} onSessionSelect={handleSessionSelect} />
              )}
            </div>
          </Tabs>
        </div>
      </div>

      <div className="flex-1 flex flex-col min-w-0">
        <header className=" mx-auto flex items-center gap-4 p-4 border-b bg-card w-[50%]  rounded-2xl shadow-md  bg-red-50 mt-4 border-green-600">
          <Button variant="ghost" size="sm" className="lg:hidden" onClick={() => setSidebarOpen(true)}>
            <Menu className="h-4 w-4" />
          </Button>
          <h1 className=" mx-auto text-xl font-semibold text-center">Policy Query Assistant</h1>
        </header>

        {renderMainContent()}
      </div>

      <PdfViewerModal
        isOpen={pdfModal.isOpen}
        documentId={pdfModal.documentId}
        snippet={pdfModal.snippet}
        page={pdfModal.page}
        onClose={() => setPdfModal({ isOpen: false })}
      />
    </div>
  )
}
