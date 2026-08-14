/**
 * Heatmap of events per day of week (rows) and hour of day (columns).
 * Expects data keyed as `${dayOfWeek}-${hour}` with Monday as day 0.
 */
export default function HourGrid({ data }) {
  const days = ['Пон', 'Уто', 'Сре', 'Чет', 'Пет', 'Суб', 'Нед']
  const maxVal = Math.max(...Object.values(data), 1)

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[600px]">
        <div className="flex gap-0.5">
          <div className="w-10" />
          {Array.from({ length: 24 }, (_, h) => (
            <div key={h} className="flex-1 text-center text-[10px] text-gray-500">{h}</div>
          ))}
        </div>
        {days.map((day, dayIdx) => (
          <div key={day} className="flex gap-0.5 mt-0.5">
            <div className="w-10 text-xs text-gray-400 flex items-center">{day}</div>
            {Array.from({ length: 24 }, (_, h) => {
              const key = `${dayIdx}-${h}`
              const val = data[key] || 0
              const opacity = val > 0 ? 0.2 + (val / maxVal) * 0.8 : 0.05
              return (
                <div
                  key={h}
                  className="flex-1 aspect-square rounded-sm"
                  style={{ backgroundColor: `rgba(255,255,255,${opacity})` }}
                  title={`${day} ${h}:00 — ${val} догађаја`}
                />
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
