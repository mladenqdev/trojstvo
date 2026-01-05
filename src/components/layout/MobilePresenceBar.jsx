import { usePresence } from '../../context/PresenceContext'

const ALL_USERS = ['mladen', 'bogdan', 'dragan']

export default function MobilePresenceBar() {
  const { getOnlineUserNames } = usePresence()
  const onlineNames = getOnlineUserNames()

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-dark-card border-t border-dark-border sm:hidden z-40">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="flex items-center justify-center gap-6 h-10">
          {ALL_USERS.map((name) => {
            const isOnline = onlineNames.includes(name)
            return (
              <div
                key={name}
                className="flex items-center gap-1.5"
                title={isOnline ? `${name} je online` : `${name} je offline`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isOnline ? 'bg-green-500' : 'bg-gray-600'
                  }`}
                />
                <span
                  className={`text-xs capitalize ${
                    isOnline ? 'text-gray-300' : 'text-gray-500'
                  }`}
                >
                  {name}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
