// Single source of truth for the @mention syntax used in comments and chat.

/**
 * Extract mentioned names from text, lowercase, without the @ prefix.
 * "@Bogdan vidi ovo" -> ['bogdan']
 */
export function extractMentions(content) {
  return [...content.matchAll(/@(\w+)/g)].map((m) => m[1].toLowerCase())
}

/**
 * Split text into parts, keeping @mention tokens as separate parts
 * so they can be styled. Mention parts start with '@'.
 */
export function splitOnMentions(content) {
  return content.split(/(@\w+)/g)
}
