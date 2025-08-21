"use client"

import { useState } from "react"
import { Sidebar } from "@/components/ui/sidebar"

import ChatView from "@/app/chat/page"
import { AuthPage } from "@/components/auth/auth-page"
import { useAuth } from "@/contexts/auth-context"
import { Skeleton } from "@/components/ui/skeleton"
import { useRouter } from "next/navigation";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<"chat" | "upload">("chat")
  const { isAuthenticated, isLoading } = useAuth()


  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="space-y-4 w-full max-w-md">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <AuthPage />
  }

  return (
  <ChatView/>)
}