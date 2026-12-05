import { PageTransition } from "@/components/page-transition"

/** Remounts when the top-level page changes (Home, My Stuff, Documents…), so each fades in. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <PageTransition>{children}</PageTransition>
}
