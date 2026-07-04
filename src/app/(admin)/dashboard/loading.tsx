export default function Loading() {
  return (
    <div className="p-4 md:p-6 max-w-5xl">
      <div className="mb-6">
        <div className="h-8 w-48 rounded animate-pulse" style={{ background: 'var(--ruled)' }} />
        <div className="h-4 w-32 rounded mt-2 animate-pulse" style={{ background: 'var(--ruled)' }} />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {Array.from({length: 4}).map((_, i) => (
          <div key={i} className="rounded-xl p-4 border h-24 animate-pulse" style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }} />
        ))}
      </div>
    </div>
  );
}
