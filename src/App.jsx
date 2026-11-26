
import { useState, useEffect } from "react";

import NoteForm from "./components/NoteForm";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import NoteCard from "./components/NoteCard";
import EmptyState from "./components/EmptyState";

import { useNotes } from "./context/NotesContext";

function App() {

  const {
    notes,
    loading,
    error,
    createNote,
    updateNote,
    deleteNote,
    toggleArchive,
    fetchNotes
  } = useNotes();

  // UI states
  const [showForm, setShowForm] = useState(false);
  const [editingNote, setEditingNote] = useState(null);

  // Search states
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [sortBy, setSortBy] = useState("newest");
  const [viewMode, setViewMode] = useState("grid");
  const [activeTab, setActiveTab] = useState("all");
  const [selectedNotes, setSelectedNotes] = useState([]);

  // Toast state
  const [toast, setToast] = useState("");

  function showToast(message) {
    setToast(message);

    setTimeout(() => {
      setToast("");
    }, 2500);
  }

  // 500ms Debounced Search
  useEffect(() => {

    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 500);

    return () => {
      clearTimeout(timer);
    };

  }, [searchTerm]);

  // Keyboard shortcuts
  useEffect(() => {

    function handleKeyDown(event) {

      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();

        setEditingNote(null);
        setShowForm(true);
      }

      if (event.key === "Escape" && showForm) {
        setShowForm(false);
        setEditingNote(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };

  }, [showForm]);

  // Select notes
  function handleSelectNote(id) {

    setSelectedNotes((previous) => {

      if (previous.includes(id)) {
        return previous.filter((noteId) => noteId !== id);
      }

      return [...previous, id];
    });
  }

  // Bulk delete
  async function handleBulkDelete() {

    const confirmDelete = window.confirm(
      `Move ${selectedNotes.length} selected notes to Trash?`
    );

    if (!confirmDelete) return;

    try {

      await Promise.all(
        selectedNotes.map((id) =>
          updateNote(id, { isDeleted: true })
        )
      );

      setSelectedNotes([]);
      showToast("Selected notes moved to Trash");

    } catch (error) {
      showToast("Failed to move notes to Trash");
    }
  }

  // Create or update note
  async function handleSaveNote(noteData) {

    try {

      if (editingNote) {

        const { id, ...updatedData } = noteData;

        await updateNote(editingNote.id, updatedData);

        showToast("Note updated successfully");

      } else {

        const { id, ...newNote } = noteData;

        await createNote(newNote);

        showToast("Note created successfully");
      }

      setEditingNote(null);
      setShowForm(false);

      return true;

    } catch (error) {

      showToast("Failed to save note");

      return false;
    }
  }

  // Move note to Trash
  async function handleDeleteNote(noteId) {

    const confirmDelete = window.confirm(
      "Move this note to Trash?"
    );

    if (!confirmDelete) return;

    try {

      await updateNote(noteId, {
        isDeleted: true
      });

      setSelectedNotes((previous) =>
        previous.filter((id) => id !== noteId)
      );

      showToast("Note moved to Trash");

    } catch (error) {
      showToast("Failed to move note to Trash");
    }
  }

  // Restore note
  async function handleRestoreNote(noteId) {

    try {

      await updateNote(noteId, {
        isDeleted: false
      });

      showToast("Note restored successfully");

    } catch (error) {
      showToast("Failed to restore note");
    }
  }

  // Permanent delete
  async function handlePermanentDelete(noteId) {

    const confirmDelete = window.confirm(
      "Permanently delete this note?"
    );

    if (!confirmDelete) return;

    try {

      await deleteNote(noteId);

      setSelectedNotes((previous) =>
        previous.filter((id) => id !== noteId)
      );

      showToast("Note permanently deleted");

    } catch (error) {
      showToast("Failed to delete note");
    }
  }

  // Pin and unpin
  async function handlePinNote(noteId) {

    const note = notes.find((item) => item.id === noteId);

    if (!note) return;

    try {

      await updateNote(noteId, {
        isPinned: !note.isPinned
      });

      showToast(
        note.isPinned ? "Note unpinned" : "Note pinned"
      );

    } catch (error) {
      showToast("Failed to update pin");
    }
  }

  // Archive and unarchive
  async function handleArchiveNote(noteId) {

    try {

      await toggleArchive(noteId);

      showToast("Archive status updated");

    } catch (error) {
      showToast("Failed to update archive");
    }
  }

  // Edit note
  function handleEditNote(note) {
    setEditingNote(note);
    setShowForm(true);
  }

  // Filter notes
  const filteredNotes = notes.filter((note) => {

    const searchValue = debouncedSearch.toLowerCase();

    const matchesSearch =
      (note.title || "").toLowerCase().includes(searchValue) ||
      (note.content || "").toLowerCase().includes(searchValue) ||
      (note.category || "").toLowerCase().includes(searchValue);

    if (activeTab === "trash") {
      return note.isDeleted && matchesSearch;
    }

    if (note.isDeleted) {
      return false;
    }

    if (activeTab === "all") {
      return !note.isArchived && matchesSearch;
    }

    if (activeTab === "pinned") {
      return !note.isArchived && note.isPinned && matchesSearch;
    }

    if (activeTab === "archived") {
      return note.isArchived && matchesSearch;
    }

    return false;
  });

  // Get creation timestamp
  function getCreatedTime(note) {

    const value = note.createdAt ?? note.id;

    const timestamp =
      typeof value === "number"
        ? value
        : new Date(value).getTime();

    return Number.isNaN(timestamp) ? 0 : timestamp;
  }

  // Sort notes
  const sortedNotes = [...filteredNotes].sort((a, b) => {

    if (a.isPinned !== b.isPinned) {
      return Number(b.isPinned) - Number(a.isPinned);
    }

    if (sortBy === "newest") {
      return getCreatedTime(b) - getCreatedTime(a);
    }

    if (sortBy === "oldest") {
      return getCreatedTime(a) - getCreatedTime(b);
    }

    if (sortBy === "title-asc") {
      return (a.title || "").localeCompare(b.title || "");
    }

    if (sortBy === "title-desc") {
      return (b.title || "").localeCompare(a.title || "");
    }

    if (sortBy === "color-asc") {
      return (a.color || "").localeCompare(b.color || "");
    }

    return 0;
  });

  return (
    <div className="min-h-screen bg-black">

      <Header
        onNewNote={() => {
          setEditingNote(null);
          setShowForm(true);
        }}
        searchTerm={searchTerm}
        onSearch={setSearchTerm}
      />

      <div className="flex flex-col md:flex-row">

        <Sidebar
          activeTab={activeTab}
          onTabChange={(tab) => {
            setActiveTab(tab);
            setSelectedNotes([]);
          }}
        />

        <main className="min-w-0 flex-1 p-4 sm:p-6 md:p-8">

          <h2 className="mb-6 text-3xl font-bold text-yellow-400">
            My Notes
          </h2>

          {/* Sort Options */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="mb-6 rounded-lg border border-yellow-500/30 bg-[#151515] px-4 py-3 text-white outline-none"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="title-asc">Title A–Z</option>
            <option value="title-desc">Title Z–A</option>
            <option value="color-asc">Color A–Z</option>
          </select>

          {/* Grid and List View */}
          <div className="mb-6 flex gap-3">

            <button
              onClick={() => setViewMode("grid")}
              className={`rounded-lg px-4 py-2 ${
                viewMode === "grid"
                  ? "bg-yellow-400 text-black"
                  : "bg-[#151515] text-white"
              }`}
            >
              Grid View
            </button>

            <button
              onClick={() => setViewMode("list")}
              className={`rounded-lg px-4 py-2 ${
                viewMode === "list"
                  ? "bg-yellow-400 text-black"
                  : "bg-[#151515] text-white"
              }`}
            >
              List View
            </button>

          </div>

          {/* Bulk Delete */}
          {selectedNotes.length > 0 && activeTab !== "trash" && (
            <button
              onClick={handleBulkDelete}
              className="mb-6 rounded-lg bg-red-600 px-5 py-3 font-semibold text-white hover:bg-red-500"
            >
              Delete Selected ({selectedNotes.length})
            </button>
          )}

          {/* Note Form */}
          {showForm && (
            <NoteForm
              onClose={() => {
                setShowForm(false);
                setEditingNote(null);
              }}
              onSave={handleSaveNote}
              editingNote={editingNote}
              notes={notes}
            />
          )}

          {/* Loading State */}
          {loading && notes.length === 0 && (
  <div className="flex flex-col items-center justify-center py-10">
    <div className="h-10 w-10 animate-spin rounded-full border-4 border-yellow-500/20 border-t-yellow-400" />
    <p className="mt-4 text-sm text-yellow-400">
      Loading notes...
    </p>
  </div>
)}

          {/* Error State */}
          {error && notes.length === 0 && !loading && (
            <div className="py-10 text-center text-red-400">
              <p>{error}</p>

              <button
                onClick={fetchNotes}
                className="mt-4 rounded-lg bg-yellow-400 px-4 py-2 text-black"
              >
                Try Again
              </button>
            </div>
          )}

          {/* Notes Display */}
          {(!loading || notes.length > 0) && (
            <div
              className={
                viewMode === "grid"
                  ? "grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
                  : "flex flex-col gap-5"
              }
            >

              {sortedNotes.length > 0 ? (

                sortedNotes.map((note) => (
                  <NoteCard
                    key={note.id}
                    title={note.title}
                    content={note.content}
                    category={note.category}
                    color={note.color}
                    date={note.date}
                    isPinned={note.isPinned}
                    onPin={() => handlePinNote(note.id)}
                    isArchived={note.isArchived}
                    isDeleted={note.isDeleted}
                    onArchive={() => handleArchiveNote(note.id)}
                    onEdit={() => handleEditNote(note)}
                    onDelete={() => handleDeleteNote(note.id)}
                    onRestore={() => handleRestoreNote(note.id)}
                    onPermanentDelete={() =>
                      handlePermanentDelete(note.id)
                    }
                    isSelected={selectedNotes.includes(note.id)}
                    onSelect={() => handleSelectNote(note.id)}
                  />
                ))

              ) : (

                !loading && !error && (
                  <div
                    className={
                      viewMode === "grid"
                        ? "col-span-full"
                        : "w-full"
                    }
                  >
                    <EmptyState
                      activeTab={activeTab}
                      onNewNote={() => {
                        setEditingNote(null);
                        setShowForm(true);
                      }}
                    />
                  </div>
                )

              )}

            </div>
          )}

        </main>

      </div>

      {/* Toast Message */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-lg bg-yellow-400 px-5 py-3 font-semibold text-black shadow-lg">
          {toast}
        </div>
      )}

    </div>
  );
}

export default App;
