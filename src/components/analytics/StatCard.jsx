/**
 * Summary tile: label, big value, optional sub-line.
 */
export default function StatCard({ label, value, sub }) {
  return (
    <div className="bg-dark-card border border-dark-border rounded-lg p-4">
      <p className="text-gray-400 text-xs uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-bold text-white mt-1">{value}</p>
      {sub && <p className="text-gray-500 text-xs mt-1">{sub}</p>}
    </div>
  )
}
