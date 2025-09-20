import type React from "react"
import type { Metadata } from "next"
import { Space_Grotesk, DM_Sans } from "next/font/google"
import { Suspense } from "react"
import { AuthProvider } from "@/lib/auth-context"
import { EnrollmentProvider } from "@/lib/enrollment-context"
import { ThemeProvider } from "@/components/theme-provider"
import "./globals.css"

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-space-grotesk",
  weight: ["400", "500", "600", "700"],
})

const dmSans = DM_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-dm-sans",
  weight: ["400", "500", "600"],
})

export const metadata: Metadata = {
  title: "SwiftLearn - Learning Management System",
  description: "Modern LMS for students, instructors, and administrators",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`font-sans ${spaceGrotesk.variable} ${dmSans.variable} antialiased`}>
        <ThemeProvider>
          <AuthProvider>
            <EnrollmentProvider>
              <Suspense fallback={null}>{children}</Suspense>
            </EnrollmentProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
