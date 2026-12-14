export function StatusBadge({ value }) {
  const normalized = String(value || '').toLowerCase();
  const label = normalized.replaceAll('_', ' ');
  return (
    <span className={`badge badge-${normalized}`}>
      <span className="badge-dot" aria-hidden="true" />
      {label}
    </span>
  );
}
