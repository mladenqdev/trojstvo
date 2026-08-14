import { useState } from 'react'

const PIN = import.meta.env.VITE_ANALYTICS_PIN || '1234'

export const STORAGE_KEY = 'trojstvo_analytics_unlocked'

/**
 * PIN gate for the hidden analytics dashboard.
 * Stores the unlock permanently in localStorage.
 */
export default function PinGate({ onUnlock }) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (pin === PIN) {
      localStorage.setItem(STORAGE_KEY, 'true')
      onUnlock()
    } else {
      setError('Погрешан PIN')
      setPin('')
    }
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="bg-dark-card border border-dark-border rounded-lg p-6 w-full max-w-xs">
        <h2 className="text-lg font-semibold text-white mb-4 text-center">Аналитика</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            value={pin}
            onChange={(e) => { setPin(e.target.value); setError('') }}
            placeholder="Унеси PIN..."
            className="w-full px-4 py-3 bg-dark-bg border border-dark-border rounded-lg
                     text-white text-center text-lg tracking-widest placeholder-gray-500
                     focus:border-gray-500 focus:outline-none"
            autoFocus
          />
          {error && <p className="text-accent-danger text-sm text-center">{error}</p>}
          <button
            type="submit"
            disabled={!pin}
            className="w-full py-2 bg-white hover:bg-gray-200 text-black font-medium
                     rounded-lg transition-colors disabled:opacity-50"
          >
            Откључај
          </button>
        </form>
      </div>
    </div>
  )
}
