"use client";

import { useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/ui/StatCard";

const swatches: Array<[string, string]> = [
    ["page", "bg-page"],
    ["card", "bg-card"],
    ["card-alt", "bg-card-alt"],
    ["line", "bg-line"],
    ["primary", "bg-primary"],
    ["primary-hover", "bg-primary-hover"],
    ["secondary", "bg-secondary"],
    ["accent", "bg-accent"],
    ["success", "bg-success"],
    ["warning", "bg-warning"],
    ["danger", "bg-danger"],
];

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section>
            <h2 className="mb-4 font-heading text-2xl font-semibold">{title}</h2>
            {children}
        </section>
    );
}

export default function Styleguide() {
    const [open, setOpen] = useState(false);

    function toggleTheme() {
        const el = document.documentElement;
        el.dataset.theme = el.dataset.theme === "dark" ? "light" : "dark";
    }

    return (
        <main className="mx-auto max-w-[1200px] space-y-10 px-4 py-8 md:px-6">
            <header className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-heading text-4xl font-bold">Styleguide</h1>
                <Button variant="secondary" onClick={toggleTheme}>
                    Toggle dark preview
                </Button>
            </header>

            <Section title="Colours">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                    {swatches.map(([name, cls]) => (
                        <div key={name} className="rounded-control border border-line p-2 text-xs">
                            <div className={`h-12 rounded ${cls}`} />
                            <p className="mt-1">{name}</p>
                        </div>
                    ))}
                </div>
                <div className="mt-3 h-12 rounded-control" style={{ background: "var(--gradient)" }} aria-label="Gradient sample" />
            </Section>

            <Section title="Typography">
                <p className="font-heading text-4xl font-bold">Display heading</p>
                <p className="font-heading text-2xl font-semibold">Section heading</p>
                <p className="mt-2 text-base">Body text in Inter. Ask what our opening hours are.</p>
                <p className="text-sm text-muted">Muted caption text.</p>
            </Section>

            <Section title="Buttons">
                <div className="flex flex-wrap items-center gap-3">
                    <Button>Primary</Button>
                    <Button variant="secondary">Secondary</Button>
                    <Button variant="ghost">Ghost</Button>
                    <Button variant="danger">Danger</Button>
                    <Button size="lg">Large</Button>
                    <Button disabled>Disabled</Button>
                    <Button loading>Loading</Button>
                </div>
            </Section>

            <Section title="Form fields">
                <div className="grid gap-4 md:grid-cols-3">
                    <Input label="Name" placeholder="Your name" />
                    <Input label="Contact" defaultValue="abc" error="Enter a valid email or phone number." />
                    <Select label="Service" defaultValue="initial">
                        <option value="initial">Initial Consultation</option>
                        <option value="strategy">Strategy Session</option>
                    </Select>
                </div>
            </Section>

            <Section title="Cards and badges">
                <div className="grid gap-4 md:grid-cols-2">
                    <Card title="Card with header" action={<Button variant="ghost">Action</Button>}>
                        <p className="text-sm text-muted">Card body text.</p>
                    </Card>
                    <Card interactive>
                        <div className="flex flex-wrap gap-2">
                            <Badge tone="resolved" />
                            <Badge tone="unresolved" />
                            <Badge tone="booked" />
                            <Badge tone="active" />
                        </div>
                    </Card>
                </div>
            </Section>

            <Section title="Stat cards">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard label="Total conversations" value={128} delta="+12 this week" />
                    <StatCard label="Resolved" value={96} />
                    <StatCard label="Appointments booked" value={31} />
                    <StatCard label="Loading" value="" loading />
                </div>
            </Section>

            <Section title="States">
                <div className="space-y-4">
                    <Skeleton className="h-10 w-full" />
                    <ErrorBanner message="I could not answer that. Please try again or type your question." onRetry={() => { }} />
                    <EmptyState
                        title="No conversations yet"
                        description="Try the voice demo to create your first one."
                        action={<Button>Try the demo</Button>}
                    />
                </div>
            </Section>

            <Section title="Modal">
                <Button onClick={() => setOpen(true)}>End conversation</Button>
                <Modal open={open} onClose={() => setOpen(false)} title="End this conversation?">
                    <p className="text-sm text-muted">We will save a summary and close the chat.</p>
                    <div className="mt-5 flex justify-end gap-3">
                        <Button variant="ghost" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                        <Button variant="danger" onClick={() => setOpen(false)}>
                            End
                        </Button>
                    </div>
                </Modal>
            </Section>
        </main>
    );
}