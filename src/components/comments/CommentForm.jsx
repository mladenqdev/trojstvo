import { useState, useRef } from "react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useAnalytics } from "../../hooks/useAnalytics";
import { ALLOWED_USERS } from "../../lib/users";
import { extractMentions } from "../../lib/mentions";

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
      addToast("Грешка при слању коментара", "error");
      setLoading(false);
      return;
    }

    // Handle mentions - create notifications (single users fetch, batched inserts)
    const mentionedNames = extractMentions(content).filter(
      (name) => name !== user.name
    );

    const { data: allUsers } = await supabase.from("users").select("id, name");
    const usersByName = new Map((allUsers || []).map((u) => [u.name, u]));

    const mentionedUsers = [...new Set(mentionedNames)]
      .map((name) => usersByName.get(name))
      .filter(Boolean);

    const notifications = mentionedUsers.map((u) => ({
      user_id: u.id,
      type: "mention",
      reference_id: postId,
      reference_type: "post",
      from_user_id: user.id,
    }));

    // Notify post author (if not self and not already mentioned)
    if (postUserId && postUserId !== user.id) {
      const postAuthor = (allUsers || []).find((u) => u.id === postUserId);
      if (postAuthor && !mentionedNames.includes(postAuthor.name)) {
        notifications.push({
          user_id: postUserId,
          type: "comment",
          reference_id: postId,
          reference_type: "post",
          from_user_id: user.id,
        });
      }
    }

    if (notifications.length > 0) {
      await supabase.from("notifications").insert(notifications);
    }

    if (mentionedUsers.length > 0) {
      await supabase.from("mentions").insert(
        mentionedUsers.map((u) => ({
          user_id: u.id,
          source_type: "comment",
          source_id: commentData.id,
        }))
      );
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
          placeholder="Коментар... (користи @ за таговање)"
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
          {loading ? "..." : "Пошаљи"}
        </button>
      </form>
    </div>
  );
}
