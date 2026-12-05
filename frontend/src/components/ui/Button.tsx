"use client";

import type { ButtonHTMLAttributes } from "react";
import { cx } from "@/lib/cx";
import { Spinner } from "./Spinner";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "md" | "lg";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: Variant;
    size?: Size;
    loading?: boolean;
};

const variants: Record<Variant, string> = {
    primary: "bg-primary text-white hover:bg-primary-hover",
    secondary: "border border-line bg-card text-fg hover:bg-card-alt",
    ghost: "bg-transparent text-fg hover:bg-card-alt",
    danger: "bg-danger text-white hover:opacity-90",
};

const sizes: Record<Size, string> = {
    md: "h-10 px-4 text-sm",
    lg: "h-12 px-6 text-base",
};

export function Button({
    variant = "primary",
    size = "md",
    loading = false,
    disabled,
    className,
    children,
    ...rest
}: Props) {
    return (
        <button
            type="button"
            disabled={disabled || loading}
            aria-busy={loading || undefined}
            className={cx(
                "inline-flex items-center justify-center gap-2 rounded-control font-medium transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-page",
                "disabled:cursor-not-allowed disabled:opacity-50",
                variants[variant],
                sizes[size],
                className,
            )}
            {...rest}
        >
            {loading && <Spinner />}
            {children}
        </button>
    );
}