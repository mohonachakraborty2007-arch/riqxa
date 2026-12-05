import { Card } from "./Card";
import { Skeleton } from "./Skeleton";

type Props = {
    label: string;
    value: string | number;
    delta?: string;
    loading?: boolean;
};

export function StatCard({ label, value, delta, loading }: Props) {
    return (
        <Card>
            {loading ? (
                <>
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="mt-3 h-8 w-16" />
                </>
            ) : (
                <>
                    <p className="text-sm text-muted">{label}</p>
                    <p className="mt-1 font-heading text-3xl font-bold">{value}</p>
                    {delta && <p className="mt-1 text-xs text-muted">{delta}</p>}
                </>
            )}
        </Card>
    );
}