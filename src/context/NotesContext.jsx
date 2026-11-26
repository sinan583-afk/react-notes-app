
import {
  createContext,
  useContext,
  useState,
  useEffect
} from "react";

import axios from "axios";

// 1. Create Context
const NotesContext = createContext();

// 2. JSON Server API URL
const API_URL = "http://localhost:3001/notes";

// 3. Create Provider
export function NotesProvider({ children }) {

  // 4. Store all notes
  const [notes, setNotes] = useState([]);

  // 5. Loading state
  const [loading, setLoading] = useState(false);

  // 6. Error state
  const [error, setError] = useState(null);

  // 7. Fetch all notes
  async function fetchNotes() {
    try {
      setLoading(true);
      setError(null);

      const response = await axios.get(API_URL);

      setNotes(response.data);

    } catch (error) {
      setError("Failed to fetch notes");
      console.error(error);

    } finally {
      setLoading(false);
    }
  }

  // 8. Create a new note
  async function createNote(note) {
    try {
      setError(null);

      const response = await axios.post(API_URL, note);

      setNotes((previousNotes) => [
        response.data,
        ...previousNotes
      ]);

      return response.data;

    } catch (error) {
      setError("Failed to create note");
      throw error;
    }
  }

  // 9. Update an existing note
  async function updateNote(id, updates) {
    try {
      setError(null);

      const response = await axios.patch(
        `${API_URL}/${id}`,
        updates
      );

      setNotes((previousNotes) =>
        previousNotes.map((note) =>
          note.id === id ? response.data : note
        )
      );

      return response.data;

    } catch (error) {
      setError("Failed to update note");
      throw error;
    }
  }

  // 10. Permanently delete a note
  async function deleteNote(id) {
    try {
      setError(null);

      await axios.delete(`${API_URL}/${id}`);

      setNotes((previousNotes) =>
        previousNotes.filter((note) => note.id !== id)
      );

    } catch (error) {
      setError("Failed to delete note");
      throw error;
    }
  }

  // 11. Archive or unarchive a note
  async function toggleArchive(id) {
    const note = notes.find((item) => item.id === id);

    if (!note) return;

    return updateNote(id, {
      isArchived: !note.isArchived
    });
  }

  // 12. Search notes
  function searchNotes(query) {
    const searchValue = query.toLowerCase().trim();

    return notes.filter((note) =>
      (note.title || "").toLowerCase().includes(searchValue) ||
      (note.content || "").toLowerCase().includes(searchValue) ||
      (note.category || "").toLowerCase().includes(searchValue)
    );
  }

  // 13. Fetch notes when Provider loads
  useEffect(() => {
    fetchNotes();
  }, []);

  // 14. Share data and functions
  return (
    <NotesContext.Provider
      value={{
        notes,
        loading,
        error,
        fetchNotes,
        createNote,
        updateNote,
        deleteNote,
        toggleArchive,
        searchNotes
      }}
    >
      {children}
    </NotesContext.Provider>
  );
}

// 15. Custom Hook
export function useNotes() {
  return useContext(NotesContext);
}
