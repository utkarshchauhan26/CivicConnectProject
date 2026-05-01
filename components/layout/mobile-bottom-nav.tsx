'use client'

import { Home, Plus, Briefcase, User, Newspaper, Trophy } from 'lucide-react'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import ThemeToggle from '@/components/theme-toggle'

export default function MobileBottomNav() {
  const [activeTab, setActiveTab] = useState('home')
  const router = useRouter()

  const navItems = [
    { id: 'home',        icon: Home,      label: 'Home',       href: '/' },
    { id: 'news',        icon: Newspaper, label: 'News',       href: '/news' },
    { id: 'leaderboard', icon: Trophy,    label: 'Ranks',      href: '/leaderboard' },
    { id: 'profile',     icon: User,      label: 'Profile',    href: '/profile' },
  ]

  return (
    <>
      <nav className="bg-background border-t border-border flex justify-around items-center py-2 pb-4 px-2">
        {navItems.map((item) => {
          const IconComponent = item.icon
          const isActive = activeTab === item.id
          return (
            <button
              key={item.id}
              onClick={() => { setActiveTab(item.id); router.push(item.href) }}
              className={`flex flex-col items-center gap-0.5 py-2 px-3 rounded-xl transition-colors ${
                isActive
                  ? 'text-blue-500 dark:text-blue-400'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <IconComponent size={22} />
              <span className="text-[10px] font-medium">{item.label}</span>
            </button>
          )
        })}
        {/* Theme toggle compact in mobile nav */}
        <ThemeToggle compact />
      </nav>

      {/* FAB */}
      <button
        onClick={() => router.push('/report')}
        className="fixed bottom-24 right-4 md:hidden w-14 h-14 bg-blue-500 hover:bg-blue-600 text-white rounded-full flex items-center justify-center shadow-xl hover:shadow-blue-500/30 transition-all z-50 active:scale-95"
        title="Report an issue"
      >
        <Plus size={26} />
      </button>
    </>
  )
}
