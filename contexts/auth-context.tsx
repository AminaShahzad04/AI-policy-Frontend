"use client"

import React, { createContext, useContext, useEffect, useState } from 'react'
import { User, authAPI, tokenManager } from '@/lib/auth'

interface AuthContextType {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const isAuthenticated = !!user

  const login = async (email: string, password: string) => {
    try {
      const authResponse = await authAPI.login({ email, password })
      tokenManager.setToken(authResponse.access_token)
      
      const userInfo = await authAPI.getCurrentUser(authResponse.access_token)
      setUser(userInfo)
      
      // Store user info for persistence
      localStorage.setItem('user', JSON.stringify(userInfo))
    } catch (error) {
      console.error('Login failed:', error)
      throw error
    }
  }

  const logout = () => {
    setUser(null)
    tokenManager.removeToken()
    localStorage.removeItem('user')
    authAPI.logout()
  }

  const refreshUser = async () => {
    const token = tokenManager.getToken()
    if (!token) {
      setIsLoading(false)
      return
    }

    if (tokenManager.isTokenExpired(token)) {
      logout()
      setIsLoading(false)
      return
    }

    try {
      const userInfo = await authAPI.getCurrentUser(token)
      setUser(userInfo)
      localStorage.setItem('user', JSON.stringify(userInfo))
    } catch (error) {
      console.error('Failed to refresh user:', error)
      logout()
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    // Check for existing authentication on mount
    const token = tokenManager.getToken()
    const storedUser = localStorage.getItem('user')
    
    if (token && storedUser && !tokenManager.isTokenExpired(token)) {
      try {
        setUser(JSON.parse(storedUser))
        // Refresh user data from server
        refreshUser()
      } catch (error) {
        console.error('Failed to parse stored user:', error)
        logout()
        setIsLoading(false)
      }
    } else {
      setIsLoading(false)
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
