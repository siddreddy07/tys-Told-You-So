import type { Metadata } from "next"
import { Grandstander, Mali } from "next/font/google"

import "./globals.css"
import { AddDrawer } from "@/components/add-drawer"
import { AuthDialog } from "@/components/auth-dialog"
import { AuthSession } from "@/components/auth-session"
import { ReceiptPrint } from "@/components/receipt-print"
import { Navbar } from "@/components/navbar"
import { Toaster } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"

// Grandstander: bouncy, rounded headings. Mali: soft, friendly body text that stays easy to read.
// No preload: Firefox warns about every preloaded font it hasn't drawn within a few seconds.
// They still load from the CSS, and next/font's size-matched fallback keeps the swap barely visible.
const display = Grandstander({
  subsets: ["latin"],
  variable: "--font-display-face",
  preload: false,
})
const body = Mali({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-body-face",
  preload: false,
})

export const metadata: Metadata = {
  title: "Told You So",
  description:
    "Keep every bill, warranty and repair for the things you own in one place.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={cn("antialiased", display.variable, body.variable)}
    >
      <body className="flex h-dvh flex-col overflow-hidden">
        <ReceiptPrint />
        <Navbar />
        <main
          id="page-scroll"
          className="min-h-0 flex-1 overflow-y-auto pb-28 lg:pb-16"
        >
          {children}
        </main>
        <AddDrawer />
        <AuthSession />
        <AuthDialog />
        <Toaster position="top-center" />
      </body>
    </html>
  )
}
