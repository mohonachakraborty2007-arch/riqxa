import { Inbox } from "lucide-react";
import type { ReactNode } from "react";

type Props = { title: string; description?: string; action?: ReactNode };

export function EmptyState({ title, description, action }: Props) {
    return (
        <div className="flex flex-col items-center gap-2 rounded-card border border-dashed border-line p-10 text-center">
            <Inbox className="size-8 text-muted" strokeWidth={1.75} aria-hidden="true" />
            <h3 className="font-heading text-lg font-semibold">{title}</h3>
            {description && <p className="max-w-sm text-sm text-muted">{description}</p>}
            {action}
        </div>
    );
}