import { createContext, useContext, useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { ALLOWED_USERS } from '../lib/users'
import { cyrToLat } from '../lib/transliterate'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check for stored session on mount
    const storedUser = localStorage.getItem('trojstvo_user')
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser)
        setUser(parsed)
      } catch (e) {
        localStorage.removeItem('trojstvo_user')
      }
    }
    setLoading(false)
  }, [])

  const login = async (name) => {
    // Names are stored in Latin script; accept Cyrillic input too
    const normalizedName = cyrToLat(name).toLowerCase().trim()

    if (!ALLOWED_USERS.includes(normalizedName)) {
      throw new Error('Непознато име. Дозвољени корисници: Младен, Богдан, Драган')
    }

    // Fetch user from database
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('name', normalizedName)
      .single()

    if (error) {
      throw new Error('Грешка при пријави. Провери да ли је база података подешена.')
    }

    const userData = {
      id: data.id,
      name: data.name,
      role: data.role,
      avatar_url: data.avatar_url,
    }

    setUser(userData)
    localStorage.setItem('trojstvo_user', JSON.stringify(userData))

    return userData
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem('trojstvo_user')
  }

  const isAdmin = user?.role === 'admin'

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, isAdmin }}>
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
