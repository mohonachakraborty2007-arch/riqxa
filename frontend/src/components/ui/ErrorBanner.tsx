"use client";

import { AlertCircle } from "lucide-react";
import { Button } from "./Button";

type Props = { message: string; onRetry?: () => void };

export function ErrorBanner({ message, onRetry }: Props) {
    return (
        <div
            role="alert"
            className="flex items-start gap-3 rounded-control border border-danger bg-danger/10 p-4 text-fg"
        >
            <AlertCircle className="mt-0.5 size-5 shrink-0 text-danger-text" strokeWidth={1.75} aria-hidden="true" />
            <p className="flex-1 text-sm">{message}</p>
            {onRetry && (
                <Button variant="secondary" onClick={onRetry}>
                    Retry
                </Button>
            )}
        </div>
    );
}