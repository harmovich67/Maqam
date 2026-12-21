export default function StatCard({ label, value, hint, icon: Icon, tone = 'light' }) {
  return (
    <div className={`rounded-2xl border p-4 ${tone === 'dark' ? 'border-white/10 bg-night text-cream' : 'border-ink/8 bg-shell'}`}>
      <div className="flex items-center justify-between">
        <p className={`text-[0.72rem] font-bold uppercase tracking-wider ${tone === 'dark' ? 'text-cream/50' : 'text-muted'}`}>{label}</p>
        {Icon ? <Icon size={15} className="text-brass" /> : null}
      </div>
      <p className="mt-2 font-display text-2xl font-extrabold">{value}</p>
      {hint ? <p className={`mt-0.5 text-[0.72rem] font-semibold ${tone === 'dark' ? 'text-cream/50' : 'text-muted'}`}>{hint}</p> : null}
    </div>
  );
}
