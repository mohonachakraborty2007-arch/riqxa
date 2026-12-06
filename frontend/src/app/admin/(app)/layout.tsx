import type { ReactNode } from "react";
import { AdminGate } from "@/components/admin/AdminGate";

export default function ProtectedAdminLayout({ children }: { children: ReactNode }) {
  return <AdminGate>{children}</AdminGate>;
}
