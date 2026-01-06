import { useState, useRef, useEffect } from "react";
import EmojiPicker from "emoji-picker-react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { ALLOWED_USERS } from "../../lib/users";

export default function CommentForm({ postId }) {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [showMentions, setShowMentions] = useState(false);
  const [mentionFilter, setMentionFilter] = useState("");
  const inputRef = useRef(null);
  const emojiPickerRef = useRef(null);

  // Close emoji picker on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        emojiPickerRef.current &&
        !emojiPickerRef.current.contains(e.target)
      ) {
        setShowEmoji(false);
      }
    };

    if (showEmoji) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showEmoji]);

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

  const handleEmojiClick = (emojiData) => {
    setContent((prev) => prev + emojiData.emoji);
    setShowEmoji(false);
    inputRef.current?.focus();
  };

  const filteredUsers = ALLOWED_USERS.filter(
    (name) => name.includes(mentionFilter) && name !== user.name
  );

  return (
    <div className="relative px-4 py-3 border-t border-dark-border">
      {showEmoji && (
        <div
          ref={emojiPickerRef}
          className="absolute bottom-full left-4 mb-2 z-10"
        >
          <EmojiPicker
            onEmojiClick={handleEmojiClick}
            theme="dark"
            width={300}
            height={350}
          />
        </div>
      )}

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
        <button
          type="button"
          onClick={() => setShowEmoji(!showEmoji)}
          className="hidden sm:block p-2 text-gray-400 hover:text-white transition-colors"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </button>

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
