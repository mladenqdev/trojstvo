import { useState, useRef, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useSearchParams } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAnalytics } from "../hooks/useAnalytics";
import { exportRankingsToHtml } from "../lib/exportRankings";
import AuthorList from "../components/rankings/AuthorList";
import AuthorForm from "../components/rankings/AuthorForm";
import DiscussionThread from "../components/rankings/DiscussionThread";
import PlaylistModal from "../components/rankings/PlaylistModal";

export default function RankingsPage() {
  const { isAdmin } = useAuth();
  const { trackEvent } = useAnalytics();
  const [showForm, setShowForm] = useState(false);
  const [editingAuthor, setEditingAuthor] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [authors, setAuthors] = useState([]);
  const formRef = useRef(null);
  const discussionRef = useRef(null);
  const scrollToDiscussionRef = useRef(false);
  const authorsLoadedRef = useRef(false);
  const [searchParams, setSearchParams] = useSearchParams();

  // Check if we need to scroll to discussion (from notification click)
  useEffect(() => {
    if (searchParams.get('scroll') === 'discussion') {
      setSearchParams({}, { replace: true })
      if (authorsLoadedRef.current) {
        // Already on the page, scroll directly
        setTimeout(() => {
          discussionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }, 100)
      } else {
        // First load, wait for authors
        scrollToDiscussionRef.current = true
      }
    }
  }, [searchParams, setSearchParams])

  const handleAuthorsLoaded = () => {
    authorsLoadedRef.current = true
    if (scrollToDiscussionRef.current) {
      scrollToDiscussionRef.current = false
      setTimeout(() => {
        discussionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 100)
    }
  }

  // Fetch authors for playlist modal
  useEffect(() => {
    const fetchAuthors = async () => {
      const { data } = await supabase
        .from("authors")
        .select("*")
        .order("rank", { ascending: true })
        .order("display_order", { ascending: true });
      if (data) setAuthors(data);
    };
    fetchAuthors();
  }, []);

  const handleEdit = (author) => {
    setEditingAuthor(author);
    setShowForm(true);
  };

  // Scroll to form when it opens
  useEffect(() => {
    if (showForm && formRef.current) {
      setTimeout(() => {
        formRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 100);
    }
  }, [showForm]);

  const handleFormClose = () => {
    setShowForm(false);
    setEditingAuthor(null);
  };

  const handleExport = async () => {
    trackEvent('export_rankings');
    setExporting(true);
    try {
      await exportRankingsToHtml();
    } catch (err) {
      console.error("Export failed:", err);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <button
          onClick={() => setShowPlaylistModal(true)}
          className="px-4 py-2 bg-red-600 hover:bg-red-700
                   text-white text-sm font-medium rounded-lg transition-colors
                   flex items-center gap-2"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
            <path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z" />
          </svg>
          Kreiraj plejlistu
        </button>
        <button
          onClick={handleExport}
          disabled={exporting}
          className="px-4 py-2 bg-dark-card hover:bg-dark-hover border border-dark-border
                   text-white text-sm font-medium rounded-lg transition-colors
                   disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {exporting ? (
            <>
              <svg
                className="w-4 h-4 animate-spin"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
              Eksportujem...
            </>
          ) : (
            <>
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              Eksportuj
            </>
          )}
        </button>
      </div>

      <AuthorList onEdit={isAdmin ? handleEdit : undefined} isAdmin={isAdmin} onLoaded={handleAuthorsLoaded} />

      {isAdmin && (
        <>
          <button
            onClick={() => setShowForm(!showForm)}
            className="w-full px-4 py-2 bg-dark-card hover:bg-dark-hover border border-dark-border
                     text-white text-sm font-medium rounded-lg transition-colors"
          >
            {showForm ? "Otkaži" : "+ Dodaj autora"}
          </button>
          {showForm && (
            <div ref={formRef}>
              <AuthorForm author={editingAuthor} onClose={handleFormClose} />
            </div>
          )}
        </>
      )}

      <div ref={discussionRef} className="pt-6 border-t border-dark-border">
        <h2 className="text-xl font-semibold text-white mb-4">Diskusija</h2>
        <DiscussionThread />
      </div>

      {showPlaylistModal && (
        <PlaylistModal
          authors={authors}
          onClose={() => setShowPlaylistModal(false)}
        />
      )}
    </div>
  );
}
