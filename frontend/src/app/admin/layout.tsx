import type { ReactNode } from "react";

export const metadata = {
  title: "RIQXA Admin",
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return children;
}
