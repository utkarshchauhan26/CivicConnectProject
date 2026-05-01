'use client'

import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'

export default function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  // Avoid hydration mismatch — only render after mount
  useEffect(() => setMounted(true), [])

  if (!mounted) {
    return (
      <div className={`${compact ? 'w-8 h-8' : 'w-9 h-9'} rounded-full bg-gray-100 dark:bg-zinc-800 animate-pulse`} />
    )
  }

  const isDark = theme === 'dark'

  const toggle = () => setTheme(isDark ? 'light' : 'dark')

  if (compact) {
    return (
      <button
        onClick={toggle}
        aria-label="Toggle theme"
        className="w-8 h-8 flex items-center justify-center rounded-full text-gray-600 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
      >
        {isDark
          ? <Sun size={17} className="text-amber-400" />
          : <Moon size={17} className="text-gray-600" />
        }
      </button>
    )
  }

  return (
    <button
      onClick={toggle}
      aria-label="Toggle theme"
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="group flex items-center gap-3 w-full px-4 py-3 rounded-full transition-colors text-gray-700 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-900"
    >
      {/* Animated icon swap */}
      <div className="relative w-5 h-5 flex-shrink-0">
        <Sun
          size={20}
          className={`absolute inset-0 transition-all duration-300 text-amber-500
            ${isDark ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-90 scale-75'}`}
        />
        <Moon
          size={20}
          className={`absolute inset-0 transition-all duration-300 text-gray-600 dark:text-zinc-400
            ${isDark ? 'opacity-0 rotate-90 scale-75' : 'opacity-100 rotate-0 scale-100'}`}
        />
      </div>
      <span className="font-semibold text-lg">{isDark ? 'Light mode' : 'Dark mode'}</span>
    </button>
  )
}
