"use client"

import { useState } from "react"
import { LoginForm } from "./login-form"
import { RegisterForm } from "./register-form"

export function AuthPage() {
  const [mode, setMode] = useState<"login" | "register">("login")

  const toggleMode = () => {
    setMode(mode === "login" ? "register" : "login")
  }

  const handleRegistrationSuccess = () => {
    setMode("login")
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            AI Policy Assistant
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Your intelligent policy document companion
          </p>
        </div>
        
        {mode === "login" ? (
          <LoginForm onToggleMode={toggleMode} />
        ) : (
          <RegisterForm 
            onToggleMode={toggleMode} 
            onRegistrationSuccess={handleRegistrationSuccess}
          />
        )}
      </div>
    </div>
  )
}
