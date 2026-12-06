import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";

type Props = { label: string; value: string; hint?: string; icon: ReactNode; loading: boolean };

export function StatTile({ label, value, hint, icon, loading }: Props) {
  return (
    <Card>
      <div className="flex items-center justify-between gap-2 text-muted">
        <p className="text-sm font-medium">{label}</p>
        <span aria-hidden="true">{icon}</span>
      </div>
      {loading ? (
        <Skeleton className="mt-3 h-9 w-24" />
      ) : (
        <p className="mt-2 font-heading text-3xl font-semibold text-fg">{value}</p>
      )}
      {hint && !loading && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </Card>
  );
}
