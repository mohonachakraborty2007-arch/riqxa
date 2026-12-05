"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

type Props = {
    open: boolean;
    onClose: () => void;
    title: string;
    children: ReactNode;
};

export function Modal({ open, onClose, title, children }: Props) {
    const ref = useRef<HTMLDialogElement>(null);
    const titleId = useId();

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        if (open && !dialog.open) dialog.showModal();
        if (!open && dialog.open) dialog.close();
    }, [open]);

    return (
        <dialog
            ref={ref}
            onClose={onClose}
            aria-labelledby={titleId}
            className="m-auto w-[calc(100%-2rem)] max-w-md rounded-card border border-line bg-card p-6 text-fg shadow-card backdrop:bg-black/50"
        >
            <h2 id={titleId} className="font-heading text-xl font-semibold">
                {title}
            </h2>
            <div className="mt-3">{children}</div>
        </dialog>
    );
}