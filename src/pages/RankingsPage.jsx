import { useState, useRef, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { exportRankingsToHtml } from "../lib/exportRankings";
import AuthorList from "../components/rankings/AuthorList";
import AuthorForm from "../components/rankings/AuthorForm";
import DiscussionThread from "../components/rankings/DiscussionThread";

export default function RankingsPage() {
  const { isAdmin } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [editingAuthor, setEditingAuthor] = useState(null);
  const [exporting, setExporting] = useState(false);
  const formRef = useRef(null);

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
        {isAdmin ? (
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2 bg-white hover:bg-gray-200
                     text-black text-sm font-medium rounded-lg transition-colors"
          >
            {showForm ? "Otkaži" : "+ Dodaj autora"}
          </button>
        ) : (
          <div />
        )}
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
              Export...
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

      {showForm && isAdmin && (
        <div ref={formRef}>
          <AuthorForm author={editingAuthor} onClose={handleFormClose} />
        </div>
      )}

      <AuthorList onEdit={isAdmin ? handleEdit : undefined} isAdmin={isAdmin} />

      <div className="pt-6 border-t border-dark-border">
        <h2 className="text-xl font-semibold text-white mb-4">Diskusija</h2>
        <DiscussionThread />
      </div>
    </div>
  );
}
