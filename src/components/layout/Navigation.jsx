import { NavLink } from 'react-router-dom'

const navItems = [
  { to: '/', label: 'Početna' },
  { to: '/favorites', label: 'Omiljene' },
  { to: '/rankings', label: 'Večna Lista' },
  { to: '/gallery', label: 'Galerija' },
]

export default function Navigation() {
  return (
    <nav className="bg-dark-card border-b border-dark-border sticky top-14 z-30">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="flex gap-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `px-2 sm:px-4 py-3 text-sm font-medium transition-colors relative
                ${isActive
                  ? 'text-white'
                  : 'text-gray-500 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {item.label}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-white" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  )
}
