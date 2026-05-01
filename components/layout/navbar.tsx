'use client'

import { Heart, Mail, Search, Bell } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import ThemeToggle from '@/components/theme-toggle'

export default function Navbar() {
  const router = useRouter()
  const [currentUser, setCurrentUser] = useState<any>(null)

  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => res.json())
      .then(data => { if (data.user) setCurrentUser(data.user) })
      .catch(err => console.error('Failed to fetch user:', err))
  }, [])

  const handleProfileClick = () => {
    if (currentUser?._id) router.push(`/profile/${currentUser._id}`)
  }

  const iconBtn = 'text-gray-500 dark:text-zinc-400 hover:text-blue-500 dark:hover:text-blue-400 transition-colors p-2 hover:bg-gray-100 dark:hover:bg-zinc-900 rounded-full'

  return (
    <nav className="sticky top-0 z-40 bg-background border-b border-border px-4 py-3 flex items-center justify-between h-16 backdrop-blur-md bg-opacity-90 dark:bg-opacity-90">
      {/* Logo (desktop) */}
      <div className="hidden md:flex items-center gap-2 min-w-[40px]">
        {/* intentionally empty — logo lives in sidebar on desktop */}
      </div>

      {/* Search */}
      <div className="flex-1 max-w-md mx-2 md:mx-4">
        <div className="flex items-center gap-2 bg-gray-100 dark:bg-zinc-900 border border-transparent dark:border-zinc-800 rounded-full px-4 py-2 hover:border-blue-500 dark:hover:border-blue-500 transition-colors focus-within:border-blue-500 dark:focus-within:border-blue-500">
          <Search size={18} className="text-gray-400 dark:text-zinc-500 flex-shrink-0" />
          <input
            type="text"
            placeholder="Search issues..."
            className="bg-transparent outline-none flex-1 text-sm placeholder-gray-400 dark:placeholder-zinc-500 text-foreground"
          />
        </div>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-1">
        <button className={iconBtn} title="Notifications"><Bell size={20} /></button>
        <button className={iconBtn} title="Saved"><Heart size={20} /></button>
        <button className={iconBtn} title="Messages"><Mail size={20} /></button>

        {/* Theme toggle (compact icon mode for navbar) */}
        <ThemeToggle compact />

        {/* User rank pill */}
        {currentUser && (
          <div className="hidden lg:flex items-center gap-2 mx-1 bg-blue-50 dark:bg-blue-950/60 px-3 py-1.5 rounded-full border border-blue-100 dark:border-blue-900">
            <span className="font-bold text-blue-600 dark:text-blue-400 text-sm">
              {currentUser.points || 0} pts
            </span>
            <div className="h-4 w-px bg-blue-200 dark:bg-blue-800" />
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
              currentUser.rank === 'Civic Champion'   ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400' :
              currentUser.rank === 'Community Leader' ? 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-400' :
              currentUser.rank === 'Activist'         ? 'bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-400' :
              'bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-400'
            }`}>
              {currentUser.rank || 'Citizen'}
            </span>
          </div>
        )}

        {/* Avatar */}
        <button
          onClick={handleProfileClick}
          className="w-8 h-8 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full hover:opacity-80 transition-opacity flex items-center justify-center text-white font-bold text-sm ring-2 ring-transparent hover:ring-blue-300 dark:hover:ring-blue-800 ml-1"
          title={currentUser?.name || 'Profile'}
        >
          {currentUser?.avatar || currentUser?.name?.charAt(0).toUpperCase() || 'U'}
        </button>
      </div>
    </nav>
  )
}
