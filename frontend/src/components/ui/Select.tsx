"use client";

import { useId, type ReactNode, type SelectHTMLAttributes } from "react";
import { cx } from "@/lib/cx";

type Props = SelectHTMLAttributes<HTMLSelectElement> & {
    label: string;
    error?: string;
    children: ReactNode;
};

export function Select({ label, error, className, id, children, ...rest }: Props) {
    const autoId = useId();
    const selectId = id ?? autoId;
    const descId = `${selectId}-desc`;

    return (
        <div className="flex flex-col gap-1.5">
            <label htmlFor={selectId} className="text-sm font-medium text-fg">
                {label}
            </label>
            <select
                id={selectId}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? descId : undefined}
                className={cx(
                    "h-10 rounded-control border bg-card px-3 text-base text-fg",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
                    "disabled:cursor-not-allowed disabled:opacity-50",
                    error ? "border-danger" : "border-line",
                    className,
                )}
                {...rest}
            >
                {children}
            </select>
            {error && (
                <p id={descId} className="text-sm text-danger-text">
                    {error}
                </p>
            )}
        </div>
    );
}