'use client'

import { Home, MessageSquare, FileText, User, LogOut, Trophy, AlertCircle, Briefcase } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import ThemeToggle from '@/components/theme-toggle'
import InstallPWA from '@/components/install-pwa'

export default function Sidebar() {
  const [activeNav, setActiveNav] = useState('home')
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const router = useRouter()

  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => res.json())
      .then(data => { 
        if (data.user) {
          setCurrentUserId(data.user._id)
          if (data.user.role === 'admin') setIsAdmin(true)
        }
      })
      .catch(err => console.error('Failed to fetch user:', err))
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+Shift+A or Cmd+Shift+A to quickly open Admin panel
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        if (isAdmin) {
          e.preventDefault()
          router.push('/admin')
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isAdmin, router])

  const handleLogout = async () => {
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' })
      if (response.ok) { router.push('/login'); router.refresh() }
    } catch (error) { console.error('Logout error:', error) }
  }

  const navItems = [
    { id: 'home',        label: 'Home',          icon: Home,         href: '/' },
    { id: 'dashboard',   label: 'Feed',          icon: MessageSquare,href: '/dashboard' },
    { id: 'report',      label: 'Report Issue',  icon: AlertCircle,  href: '/report' },
    { id: 'schemes',     label: 'Govt. Schemes', icon: FileText,     href: '/schemes' },
    { id: 'news',        label: 'News',          icon: Briefcase,    href: '/news' },
    { id: 'leaderboard', label: 'Leaderboard',   icon: Trophy,       href: '/leaderboard' },
    { id: 'profile',     label: 'Profile',       icon: User,         href: `/profile/${currentUserId}` },
  ]

  if (isAdmin) {
    navItems.push({ id: 'admin', label: 'Admin Panel', icon: Briefcase, href: '/admin' })
  }

  return (
    <div className="p-4 h-full flex flex-col justify-between bg-background">
      <div className="space-y-1">
        {/* Logo */}
        <div className="flex items-center gap-2 mb-6 pl-4">
          <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold text-lg">
            CC
          </div>
          <span className="font-bold text-xl text-foreground">CivicConnect</span>
        </div>

        {/* Nav items */}
        {navItems.map((item) => {
          const IconComponent = item.icon
          const isActive = activeNav === item.id
          return (
            <button
              key={item.id}
              onClick={() => { setActiveNav(item.id); if (item.href) router.push(item.href) }}
              className={`w-full flex items-center gap-4 px-4 py-3 rounded-full transition-colors ${
                isActive
                  ? 'bg-gray-100 dark:bg-zinc-900 text-blue-500 dark:text-blue-400 font-bold'
                  : 'text-foreground hover:bg-gray-100 dark:hover:bg-zinc-900'
              }`}
            >
              <IconComponent size={20} />
              <span className="font-semibold text-lg">{item.label}</span>
            </button>
          )
        })}
      </div>

      <div className="space-y-1">
        {/* Theme toggle */}
        <ThemeToggle />

        {/* Post Issue button */}
        <button
          className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 rounded-full text-lg transition-colors"
          onClick={() => router.push('/report')}
        >
          Post Issue
        </button>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-4 py-3 text-foreground hover:bg-gray-100 dark:hover:bg-zinc-900 rounded-full transition-colors"
        >
          <LogOut size={20} />
          <span>Logout</span>
        </button>

        {/* Install PWA Prompt */}
        <InstallPWA />
      </div>
    </div>
  )
}
