import { trackEvent } from '../lib/tracking'

export function useAnalytics() {
  return { trackEvent }
}
