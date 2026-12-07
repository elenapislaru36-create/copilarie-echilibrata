import type { RequestStatus } from "@/lib/requests";

export function StatusBadge({ status, label }: { status: RequestStatus; label: string }) {
  return (
    <span className="status-badge" data-status={status}>
      {label}
    </span>
  );
}
