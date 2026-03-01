import { useState, useRef } from "react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useAnalytics } from "../../hooks/useAnalytics";
import { ALLOWED_USERS } from "../../lib/users";

export default function CommentForm({ postId, postUserId }) {
  const { user } = useAuth();
  const { addToast } = useToast();
  const { trackEvent } = useAnalytics();
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [showMentions, setShowMentions] = useState(false);
  const [mentionFilter, setMentionFilter] = useState("");
  const inputRef = useRef(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim() || loading) return;

    setLoading(true);

    // Create comment
    const { data: commentData, error } = await supabase
      .from("comments")
      .insert({
        post_id: postId,
        user_id: user.id,
        content: content.trim(),
      })
      .select()
      .single();

    if (error) {
      addToast("Greška pri slanju komentara", "error");
      setLoading(false);
      return;
    }

    // Handle mentions - create notifications
    const mentions = content.match(/@(\w+)/g) || [];
    for (const mention of mentions) {
      const mentionedName = mention.slice(1).toLowerCase();
      if (mentionedName !== user.name) {
        // Get mentioned user's ID
        const { data: mentionedUser } = await supabase
          .from("users")
          .select("id")
          .eq("name", mentionedName)
          .single();

        if (mentionedUser) {
          // Create notification
          await supabase.from("notifications").insert({
            user_id: mentionedUser.id,
            type: "mention",
            reference_id: postId,
            reference_type: "post",
            from_user_id: user.id,
          });

          // Create mention record
          await supabase.from("mentions").insert({
            user_id: mentionedUser.id,
            source_type: "comment",
            source_id: commentData.id,
          });
        }
      }
    }

    // Notify post author (if not self and not already mentioned)
    const mentionedNames = mentions.map(m => m.slice(1).toLowerCase());
    if (postUserId && postUserId !== user.id) {
      // Check if post author was already mentioned (to avoid double notification)
      const { data: postAuthor } = await supabase
        .from('users')
        .select('name')
        .eq('id', postUserId)
        .single();

      if (postAuthor && !mentionedNames.includes(postAuthor.name)) {
        await supabase.from('notifications').insert({
          user_id: postUserId,
          type: 'comment',
          reference_id: postId,
          reference_type: 'post',
          from_user_id: user.id,
        });
      }
    }

    trackEvent('comment_create', { post_id: postId });
    setContent("");
    setLoading(false);
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    setContent(value);

    // Check for @ mentions
    const lastAtIndex = value.lastIndexOf("@");
    if (lastAtIndex !== -1) {
      const afterAt = value.slice(lastAtIndex + 1);
      if (!afterAt.includes(" ")) {
        setMentionFilter(afterAt.toLowerCase());
        setShowMentions(true);
        return;
      }
    }
    setShowMentions(false);
  };

  const insertMention = (name) => {
    const lastAtIndex = content.lastIndexOf("@");
    const newContent = content.slice(0, lastAtIndex) + `@${name} `;
    setContent(newContent);
    setShowMentions(false);
    inputRef.current?.focus();
  };

  const filteredUsers = ALLOWED_USERS.filter(
    (name) => name.includes(mentionFilter) && name !== user.name,
  );

  return (
    <div className="relative px-4 py-3 border-t border-dark-border">
      {showMentions && filteredUsers.length > 0 && (
        <div
          className="absolute bottom-full left-4 mb-2 bg-dark-card border border-dark-border
                      rounded-lg shadow-lg overflow-hidden z-10"
        >
          {filteredUsers.map((name) => (
            <button
              key={name}
              onClick={() => insertMention(name)}
              className="w-full px-4 py-2 text-left text-sm text-white hover:bg-dark-hover
                       capitalize"
            >
              @{name}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          ref={inputRef}
          type="text"
          value={content}
          onChange={handleInputChange}
          disabled={loading}
          placeholder="Komentar... (koristi @ za tagovanje)"
          className="flex-1 px-3 py-2 bg-dark-bg border border-dark-border rounded-lg
                   text-white text-base placeholder-gray-500 focus:border-gray-500
                   focus:outline-none disabled:opacity-50"
        />

        <button
          type="submit"
          disabled={!content.trim() || loading}
          className="px-4 py-2 bg-white hover:bg-gray-200
                   text-black text-sm rounded-lg transition-colors
                   disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? "..." : "Pošalji"}
        </button>
      </form>
    </div>
  );
}
