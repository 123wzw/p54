import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { v4 as uuidv4 } from 'uuid'

const UserContext = createContext(null)

const COLORS = [
  '#1890ff',
  '#52c41a',
  '#faad14',
  '#f5222d',
  '#722ed1',
  '#13c2c2',
  '#eb2f96',
  '#fa8c16',
]

export function UserProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const savedUser = localStorage.getItem('ancient_ocr_user')
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser))
      } catch (e) {
        console.error('Failed to parse saved user:', e)
      }
    }
    setLoading(false)
  }, [])

  const login = useCallback(async (username, nickname) => {
    const randomIndex = Math.floor(Math.random() * COLORS.length)
    const newUser = {
      id: uuidv4(),
      username,
      nickname: nickname || username,
      color: COLORS[randomIndex],
      created_at: new Date().toISOString(),
    }

    localStorage.setItem('ancient_ocr_user', JSON.stringify(newUser))
    setUser(newUser)
    return newUser
  }, [])

  const updateUser = useCallback((updates) => {
    if (!user) return

    const updatedUser = { ...user, ...updates }
    localStorage.setItem('ancient_ocr_user', JSON.stringify(updatedUser))
    setUser(updatedUser)
    return updatedUser
  }, [user])

  const logout = useCallback(() => {
    localStorage.removeItem('ancient_ocr_user')
    setUser(null)
  }, [])

  const value = {
    user,
    loading,
    login,
    updateUser,
    logout,
    colors: COLORS,
  }

  if (loading) {
    return <div>加载中...</div>
  }

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}

export function useUser() {
  const context = useContext(UserContext)
  if (!context) {
    throw new Error('useUser must be used within a UserProvider')
  }
  return context
}
