import { formatDistanceToNow } from 'date-fns'
import { sr } from 'date-fns/locale'

export default function ChatMessage({ message, isOwn }) {
  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[80%] px-3 py-2 rounded-lg ${
          isOwn
            ? 'bg-gray-700 text-white'
            : 'bg-dark-hover text-gray-100'
        }`}
      >
        {!isOwn && (
          <p className="text-xs font-medium text-gray-400 mb-1 capitalize">
            {message.user?.name}
          </p>
        )}
        <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
        <p className={`text-xs mt-1 ${isOwn ? 'text-white/60' : 'text-gray-500'}`}>
          {formatDistanceToNow(new Date(message.created_at), {
            addSuffix: true,
            locale: sr,
          })}
        </p>
      </div>
    </div>
  )
}
