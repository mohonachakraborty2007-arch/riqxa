const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export async function getHealth(): Promise<boolean> {
    try {
        const res = await fetch(`${API_URL}/health`, { cache: "no-store" });
        if (!res.ok) return false;
        const data = await res.json();
        return data.status === "ok";
    } catch {
        return false;
    }
}