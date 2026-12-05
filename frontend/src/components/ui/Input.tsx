"use client";

import { useId, type InputHTMLAttributes } from "react";
import { cx } from "@/lib/cx";

type Props = InputHTMLAttributes<HTMLInputElement> & {
    label: string;
    error?: string;
    hint?: string;
};

export function Input({ label, error, hint, className, id, ...rest }: Props) {
    const autoId = useId();
    const inputId = id ?? autoId;
    const descId = `${inputId}-desc`;

    return (
        <div className="flex flex-col gap-1.5">
            <label htmlFor={inputId} className="text-sm font-medium text-fg">
                {label}
            </label>
            <input
                id={inputId}
                aria-invalid={error ? true : undefined}
                aria-describedby={error || hint ? descId : undefined}
                className={cx(
                    "h-10 rounded-control border bg-card px-3 text-base text-fg placeholder:text-muted",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
                    "disabled:cursor-not-allowed disabled:opacity-50",
                    error ? "border-danger" : "border-line",
                    className,
                )}
                {...rest}
            />
            {(error || hint) && (
                <p id={descId} className={cx("text-sm", error ? "text-danger-text" : "text-muted")}>
                    {error ?? hint}
                </p>
            )}
        </div>
    );
}