import type { ReactNode } from "react";

// The locale layout ([locale]/layout.tsx) renders <html> and <body>. This pass-through
// root exists so app/not-found.tsx can catch 404s that happen outside a locale page
// (unknown paths and slugs rendered on demand), as next-intl recommends.
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
