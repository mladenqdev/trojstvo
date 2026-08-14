/**
 * Horizontal bar. With fullWidthLabel the label sits above the bar
 * (used for long labels like song titles).
 */
export default function Bar({ label, value, max, color = 'bg-white', fullWidthLabel = false }) {
  const pct = max > 0 ? (value / max) * 100 : 0

  if (fullWidthLabel) {
    return (
      <div className="space-y-1">
        <div className="flex justify-between">
          <span className="text-sm text-gray-300 capitalize">{label}</span>
          <span className="text-sm text-gray-400">{value}</span>
        </div>
        <div className="bg-dark-border rounded-full h-3 overflow-hidden">
          <div className={`${color} h-3 rounded-full transition-all`} style={{ width: `${pct}%` }} />
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-gray-300 w-24 truncate capitalize">{label}</span>
      <div className="flex-1 bg-dark-border rounded-full h-4 overflow-hidden">
        <div className={`${color} h-4 rounded-full transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-sm text-gray-400 w-10 text-right">{value}</span>
    </div>
  )
}
