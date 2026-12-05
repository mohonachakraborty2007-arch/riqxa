import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "@/lib/cx";

type Props = HTMLAttributes<HTMLDivElement> & {
    title?: string;
    action?: ReactNode;
    interactive?: boolean; // hover style only; wrap in a link for real navigation
};

export function Card({ title, action, interactive, className, children, ...rest }: Props) {
    return (
        <div
            className={cx(
                "rounded-card border border-line bg-card p-5 shadow-card",
                interactive && "transition-shadow hover:shadow-lg",
                className,
            )}
            {...rest}
        >
            {(title || action) && (
                <div className="mb-4 flex items-center justify-between gap-3">
                    {title && <h2 className="font-heading text-lg font-semibold">{title}</h2>}
                    {action}
                </div>
            )}
            {children}
        </div>
    );
}