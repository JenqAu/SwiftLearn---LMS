"use client"
import type React from "react"
import { createContext, useContext, useEffect, useState } from "react"

type Theme = "light" | "dark"
type BackgroundTheme = "default" | "blue" | "pink" | "green" | "pokemon" | "nature" | "taylor" | "accessible"

interface ThemeContextType {
  theme: Theme
  setTheme: (t: Theme) => void
  toggleTheme: () => void
  backgroundTheme: BackgroundTheme
  setBackgroundTheme: (t: BackgroundTheme) => void
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    try {
      const stored = localStorage.getItem("swiftlearn_theme")
      if (stored === "light" || stored === "dark") return stored
    } catch {}
    if (
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    ) {
      return "dark"
    }
    return "light"
  })

  useEffect(() => {
    try {
      localStorage.setItem("swiftlearn_theme", theme)
    } catch {}
    const root = document.documentElement
    if (theme === "dark") root.classList.add("dark")
    else root.classList.remove("dark")
  }, [theme])

  const [backgroundTheme, setBackgroundThemeState] = useState<BackgroundTheme>(() => {
    try {
      const stored = localStorage.getItem("swiftlearn_background_theme")
      if (stored === "default" || stored === "blue" || stored === "pink" || stored === "green" || stored === "pokemon" || stored === "nature" || stored === "taylor" || stored === "accessible") return stored
    } catch {}
    return "default" // default
  })

  useEffect(() => {
    try {
      localStorage.setItem("swiftlearn_background_theme", backgroundTheme)
    } catch {}
    const body = document.body
    // Remove previous theme classes
    body.classList.remove("blue", "pink", "green", "theme-pokemon", "theme-nature", "theme-taylor", "theme-accessible")
    // Add new theme class - only apply in light mode, dark mode should be clean
    if (theme !== "dark" && backgroundTheme !== "default") {
      if (backgroundTheme === "pokemon") {
        body.classList.add("theme-pokemon")
      } else if (backgroundTheme === "nature") {
        body.classList.add("theme-nature")
      } else if (backgroundTheme === "taylor") {
        body.classList.add("theme-taylor")
      } else if (backgroundTheme === "accessible") {
        body.classList.add("theme-accessible")
      } else {
        body.classList.add(backgroundTheme)
      }
    }
  }, [backgroundTheme, theme])

  const setTheme = (t: Theme) => setThemeState(t)
  const toggleTheme = () => setThemeState(theme === "light" ? "dark" : "light")
  const setBackgroundTheme = (t: BackgroundTheme) => setBackgroundThemeState(t)

  return <ThemeContext.Provider value={{ theme, setTheme, toggleTheme, backgroundTheme, setBackgroundTheme }}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider")
  return ctx
}
