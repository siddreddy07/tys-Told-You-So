import { PageTransition } from "@/components/page-transition"

/**
 * The root template doesn't replay inside My Stuff (the top-level part stays "my-stuff"),
 * so this one does: opening a thing, or going back to the list, fades in too.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <PageTransition>{children}</PageTransition>
}
