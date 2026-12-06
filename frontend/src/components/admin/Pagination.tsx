import { Button } from "@/components/ui/Button";

type Props = {
  offset: number;
  pageSize: number;
  total: number;
  onChange: (offset: number) => void;
};

export function Pagination({ offset, pageSize, total, onChange }: Props) {
  if (total === 0) return null;
  const from = offset + 1;
  const to = Math.min(offset + pageSize, total);
  return (
    <nav aria-label="Pagination" className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted">
        Showing {from}-{to} of {total}
      </p>
      <div className="flex gap-2">
        <Button variant="secondary" disabled={offset === 0} onClick={() => onChange(Math.max(0, offset - pageSize))}>
          Previous
        </Button>
        <Button variant="secondary" disabled={to >= total} onClick={() => onChange(offset + pageSize)}>
          Next
        </Button>
      </div>
    </nav>
  );
}
