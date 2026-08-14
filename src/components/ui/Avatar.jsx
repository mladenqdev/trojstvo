import { displayName } from '../../lib/users'

const SIZES = {
  sm: 'w-6 h-6',
  md: 'w-8 h-8',
}

/**
 * User avatar: photo when avatar_url is set, otherwise the name initial.
 */
export default function Avatar({ user, size = 'md' }) {
  const sizeClass = SIZES[size] || SIZES.md

  if (user?.avatar_url) {
    return (
      <img
        src={user.avatar_url}
        alt={displayName(user.name)}
        className={`${sizeClass} rounded-full object-cover flex-shrink-0`}
      />
    )
  }

  return (
    <div
      className={`${sizeClass} bg-dark-border rounded-full flex items-center justify-center flex-shrink-0`}
    >
      <span className="text-xs text-gray-400 uppercase">{displayName(user?.name)?.[0]}</span>
    </div>
  )
}
