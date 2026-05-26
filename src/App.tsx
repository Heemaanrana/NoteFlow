import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  FileText,
  Search,
  Plus,
  Compass,
  Settings,
  Share2,
  Trash2,
  Moon,
  Sun,
  LogOut,
  Sparkles,
  BookOpen,
  Folder,
  ChevronLeft,
  ArrowLeft,
  Grid,
  List,
  Save,
  CheckCircle,
  Eye,
  Edit3,
  Calendar,
  Tag,
  Users,
  Copy,
  ChevronRight,
  User,
  ExternalLink,
  Check,
  AlertCircle,
  Loader2,
  RefreshCw,
  Clock,
  CornerDownRight,
  X
} from 'lucide-react';
import { api, setAuthToken, getSavedUser, setSavedUser, getAuthToken } from './lib/api';
import { Note, User as UserType, SharedNoteResult } from './types';
import Toast, { ToastMessage } from './components/Toast';
import ShareModal from './components/ShareModal';

export default function App() {
  
  const [token, setToken] = useState<string | null>(getAuthToken());
  const [user, setUser] = useState<UserType | null>(getSavedUser());
  const [isRegistering, setIsRegistering] = useState(false);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');

  
  const [currentScreen, setCurrentScreen] = useState<'dashboard' | 'shared' | 'settings'>('dashboard');
  const [darkMode, setDarkMode] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  
  
  const [notes, setNotes] = useState<Note[]>([]);
  const [sharedNotes, setSharedNotes] = useState<SharedNoteResult[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [loadingShared, setLoadingShared] = useState(false);
  const [currentNote, setCurrentNote] = useState<Note | null>(null);
  const [currentSharedNote, setCurrentSharedNote] = useState<SharedNoteResult | null>(null);
  const [noteIdToDelete, setNoteIdToDelete] = useState<string | null>(null);

  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editTags, setEditTags] = useState<string[]>([]);
  const [newTagInput, setNewTagInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'dirty'>('saved');

  
  const [aiLoading, setAiLoading] = useState(false);
  const [aiOutput, setAiOutput] = useState<string | null>(null);
  const [aiActionType, setAiActionType] = useState<'summarize' | 'improve' | 'extract' | 'tags' | null>(null);
  const [isAiPanelOpen, setIsAiPanelOpen] = useState(false);

  
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [sharingNote, setSharingNote] = useState<Note | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);

  
  useEffect(() => {
    
    const savedTheme = localStorage.getItem('noteflow_theme');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = savedTheme === 'dark' || (!savedTheme && systemPrefersDark);
    setDarkMode(isDark);
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    
    if (token) {
      api.checkMe()
        .then((userData) => {
          setUser(userData);
        })
        .catch(() => {
          
          handleLogout();
        });
    }
  }, []);

  
  useEffect(() => {
    setAuthToken(token);
    if (token) {
      fetchNotes();
      fetchSharedNotes();
    } else {
      setNotes([]);
      setSharedNotes([]);
      setCurrentNote(null);
      setCurrentSharedNote(null);
    }
  }, [token]);

  
  const fetchNotes = async () => {
    setLoadingNotes(true);
    try {
      const data = await api.getNotes();
      setNotes(data);
    } catch (e: any) {
      addToast(e.message || 'Error occurred retrieving notes.', 'error');
    } finally {
      setLoadingNotes(false);
    }
  };

  
  const fetchSharedNotes = async () => {
    setLoadingShared(true);
    try {
      const data = await api.getSharedNotes();
      setSharedNotes(data);
    } catch (e: any) {
      addToast('Could not load workspace files shared with you.', 'error');
    } finally {
      setLoadingShared(false);
    }
  };

  
  const addToast = (text: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, text }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  
  const toggleDarkMode = () => {
    const nextDark = !darkMode;
    setDarkMode(nextDark);
    localStorage.setItem('noteflow_theme', nextDark ? 'dark' : 'light');
    if (nextDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail || !authPassword || (isRegistering && !authName)) {
      addToast('All auth inputs must be completed correctly.', 'error');
      return;
    }

    setIsAuthenticating(true);
    try {
      if (isRegistering) {
        const res = await api.register(authEmail, authName, authPassword);
        setToken(res.token);
        setUser(res.user);
        addToast(`Welcome to NoteFlow, ${res.user.name}!`, 'success');
      } else {
        const res = await api.login(authEmail, authPassword);
        setToken(res.token);
        setUser(res.user);
        addToast(`Welcome back, ${res.user.name}!`, 'success');
      }
      
      setAuthEmail('');
      setAuthPassword('');
      setAuthName('');
    } catch (e: any) {
      addToast(e.message || 'Authentication process failed.', 'error');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleLogout = () => {
    api.logout();
    setToken(null);
    setUser(null);
    addToast('You have successfully signed out of NoteFlow.', 'info');
  };

  
  const handleCreateNote = async () => {
    try {
      const newNote = await api.createNote('New Note', '', []);
      setNotes((prev) => [newNote, ...prev]);
      handleSelectNote(newNote);
      addToast('Note initialized successfully.', 'success');
    } catch (e: any) {
      addToast('Failed to create new document draft.', 'error');
    }
  };

  
  const handleDeleteNote = (noteId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setNoteIdToDelete(noteId);
  };

  const handleConfirmDelete = async () => {
    if (!noteIdToDelete) return;
    try {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
      await api.deleteNote(noteIdToDelete);
      setNotes((prev) => prev.filter((n) => n.id !== noteIdToDelete));
      addToast('Note deleted successfully.', 'success');
      if (currentNote?.id === noteIdToDelete) {
        setCurrentNote(null);
      }
    } catch (e: any) {
      addToast(e.message || 'Failed to remove note.', 'error');
    } finally {
      setNoteIdToDelete(null);
    }
  };

  
  const handleSelectNote = (note: Note) => {
    setCurrentSharedNote(null); 
    setCurrentNote(note);
    setEditTitle(note.title);
    setEditContent(note.content);
    setEditTags(note.tags || []);
    setSaveStatus('saved');
    setIsAiPanelOpen(false);
    setAiOutput(null);
  };

  
  const handleSelectSharedNote = (shared: SharedNoteResult) => {
    setCurrentNote(null); 
    setCurrentSharedNote(shared);
    setEditTitle(shared.note.title);
    setEditContent(shared.note.content);
    setEditTags(shared.note.tags || []);
    setSaveStatus('saved');
    setIsAiPanelOpen(false);
    setAiOutput(null);
  };

  
  const saveNoteState = async (activeTitle: string, activeContent: string, activeTags: string[]) => {
    const isShared = !!currentSharedNote;
    const activeId = isShared ? currentSharedNote?.note.id : currentNote?.id;
    if (!activeId) return;

    setSaveStatus('saving');
    try {
      const updated = await api.updateNote(activeId, activeTitle, activeContent, activeTags);
      
      if (isShared) {
        
        setSharedNotes((prev) =>
          prev.map((s) => (s.note.id === activeId ? { ...s, note: updated } : s))
        );
        setCurrentSharedNote((prev) => prev ? { ...prev, note: updated } : null);
      } else {
        
        setNotes((prev) => prev.map((n) => (n.id === activeId ? updated : n)));
        setCurrentNote(updated);
      }
      setSaveStatus('saved');
    } catch (e: any) {
      setSaveStatus('dirty');
      addToast(e.message || 'Synchronizing edits failed.', 'error');
    }
  };

  
  const triggerAutoSave = (newT: string, newC: string, newTags: string[]) => {
    setSaveStatus('dirty');
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = setTimeout(() => {
      saveNoteState(newT, newC, newTags);
    }, 1500); 
  };

  
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setEditTitle(val);
    triggerAutoSave(val, editContent, editTags);
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setEditContent(val);
    triggerAutoSave(editTitle, val, editTags);
  };

  
  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    const tag = newTagInput.trim().toLowerCase();
    if (!tag) return;
    if (editTags.includes(tag)) {
      setNewTagInput('');
      return;
    }

    const updatedTags = [...editTags, tag];
    setEditTags(updatedTags);
    setNewTagInput('');
    saveNoteState(editTitle, editContent, updatedTags);
    addToast(`Tag "${tag}" added`, 'success');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    const updatedTags = editTags.filter((t) => t !== tagToRemove);
    setEditTags(updatedTags);
    saveNoteState(editTitle, editContent, updatedTags);
  };

  
  const handleAIAction = async (action: 'summarize' | 'improve' | 'extract' | 'tags') => {
    const activeNoteId = currentSharedNote ? currentSharedNote.note.id : currentNote?.id;
    if (!editContent.trim()) {
      addToast('Your note must have some text written to trigger AI assistant helpers.', 'info');
      return;
    }

    setAiLoading(true);
    setAiActionType(action);
    setIsAiPanelOpen(true);
    setAiOutput(null);

    try {
      const res = await api.runAIAssistant(action, editContent, activeNoteId);
      setAiOutput(res.result);
      addToast('Gemini assistant response generated successfully!', 'success');
    } catch (e: any) {
      addToast(e.message || 'Gemini system failed to elaborate.', 'error');
      setIsAiPanelOpen(false);
    } finally {
      setAiLoading(false);
    }
  };

  
  const handleApplyAIOutput = (mode: 'replace' | 'append' | 'tags') => {
    if (!aiOutput) return;

    if (mode === 'replace') {
      setEditContent(aiOutput);
      saveNoteState(editTitle, aiOutput, editTags);
      addToast('Note content replaced with AI generation', 'success');
    } else if (mode === 'append') {
      const newC = editContent + '\n\n---\n### AI Generated Extension:\n' + aiOutput;
      setEditContent(newC);
      saveNoteState(editTitle, newC, editTags);
      addToast('AI generated suggestion appended successfully', 'success');
    } else if (mode === 'tags') {
      
      const cleanTags = aiOutput
        .replace(/[^a-zA-Z0-9,\s]/g, '') 
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter((t) => t && t.length > 1);

      const combined = Array.from(new Set([...editTags, ...cleanTags]));
      setEditTags(combined);
      saveNoteState(editTitle, editContent, combined);
      addToast('Suggested tags integrated into note', 'success');
    }

    setIsAiPanelOpen(false);
    setAiOutput(null);
  };

  
  const allUniqueTags = Array.from(
    new Set([
      ...notes.flatMap((n) => n.tags || []),
      ...sharedNotes.flatMap((s) => s.note.tags || []),
    ])
  );

  
  const getFilteredNotes = () => {
    let result = [...notes];
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (n) =>
          n.title.toLowerCase().includes(query) ||
          n.content.toLowerCase().includes(query)
      );
    }
    if (selectedTag) {
      result = result.filter((n) => n.tags && n.tags.includes(selectedTag));
    }
    return result;
  };

  const getFilteredSharedNotes = () => {
    let result = [...sharedNotes];
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (sn) =>
          sn.note.title.toLowerCase().includes(query) ||
          sn.note.content.toLowerCase().includes(query)
      );
    }
    if (selectedTag) {
      result = result.filter((sn) => sn.note.tags && sn.note.tags.includes(selectedTag));
    }
    return result;
  };

  
  const handleCloseEditor = () => {
    if (autoSaveTimerRef.current) {
      
      clearTimeout(autoSaveTimerRef.current);
      saveNoteState(editTitle, editContent, editTags);
    }
    setCurrentNote(null);
    setCurrentSharedNote(null);
  };

  
  const isReadOnly = currentSharedNote ? currentSharedNote.permission === 'view' : false;

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 font-sans text-zinc-900 dark:text-zinc-100 flex transition-colors duration-250">
      
      
      <Toast toasts={toasts} onRemove={removeToast} />

      
      {!token ? (
        <div className="w-full min-h-screen flex items-center justify-center p-4 bg-radial-gradient from-zinc-100 to-zinc-200 dark:from-zinc-900 dark:to-zinc-950">
          <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-2xl p-8 relative overflow-hidden transition-all duration-300">
            
            
            <div className="absolute top-0 right-0 w-44 h-44 bg-indigo-500/10 dark:bg-indigo-500/5 rounded-full blur-3xl -z-10" />
            <div className="absolute bottom-0 left-0 w-44 h-44 bg-purple-500/10 dark:bg-purple-500/5 rounded-full blur-3xl -z-10" />

            
            <div className="flex flex-col items-center mb-8">
              <div className="w-12 h-12 bg-indigo-600 dark:bg-indigo-500 rounded-2xl flex items-center justify-center text-white font-bold text-2xl shadow-xl shadow-indigo-600/20 dark:shadow-indigo-500/10 mb-3 hover:scale-105 transition-transform">
                <BookOpen className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">NoteFlow</h2>
              <p className="text-zinc-400 text-xs mt-1 text-center font-medium">AI-powered, real-time Notion-inspired workspaces</p>
            </div>

            
            <div className="grid grid-cols-2 p-1 bg-zinc-100 dark:bg-zinc-950 rounded-xl mb-6">
              <button
                type="button"
                onClick={() => setIsRegistering(false)}
                className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                  !isRegistering
                    ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs'
                    : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setIsRegistering(true)}
                className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                  isRegistering
                    ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs'
                    : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleAuth} className="space-y-4">
              {isRegistering && (
                <div className="space-y-1.5 animate-fadeIn">
                  <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400 tracking-wide uppercase">Your Name</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-3 w-4.5 h-4.5 text-zinc-400" />
                    <input
                      type="text"
                      required
                      placeholder="Jane Doe"
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-800 dark:text-zinc-100 placeholder-zinc-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all text-sm"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400 tracking-wide uppercase">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-800 dark:text-zinc-100 placeholder-zinc-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400 tracking-wide uppercase">Password</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-800 dark:text-zinc-100 placeholder-zinc-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={isAuthenticating}
                className="w-full mt-6 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 disabled:cursor-not-allowed text-white font-semibold text-sm rounded-xl shadow-lg transition-all focus:ring-2 focus:ring-indigo-500/30 active:scale-98"
              >
                {isAuthenticating ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Connecting to NoteFlow...
                  </span>
                ) : isRegistering ? (
                  'Start Writing Notes Free'
                ) : (
                  'Sign In to Workspace'
                )}
              </button>
            </form>

            <div className="mt-6 border-t border-zinc-100 dark:border-zinc-800 pt-4 text-center">
              <button
                type="button"
                onClick={toggleDarkMode}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-950 dark:hover:bg-zinc-800 text-xs font-semibold text-zinc-500 dark:text-zinc-400 transition-colors"
              >
                {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-500" /> : <Moon className="w-3.5 h-3.5 text-indigo-500" />}
                Theme Options
              </button>
            </div>
          </div>
        </div>
      ) : (

        
        <div className="flex-1 flex max-w-full overflow-x-hidden min-h-screen">
          
          
          <aside
            className={`flex-shrink-0 bg-white dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-850 flex flex-col transition-all duration-300 z-30 ${
              sidebarOpen ? 'w-64' : 'w-0 -translate-x-full md:w-16 md:translate-x-0'
            } overflow-hidden`}
          >
            
            <div className="p-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 bg-indigo-600 dark:bg-indigo-500 rounded-lg flex items-center justify-center text-white font-bold flex-shrink-0">
                  <BookOpen className="w-4.5 h-4.5" />
                </div>
                {sidebarOpen && (
                  <div className="flex flex-col min-w-0">
                    <span className="font-bold tracking-tight text-sm text-zinc-900 dark:text-zinc-100">NoteFlow</span>
                    <span className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold">WORKSPACE</span>
                  </div>
                )}
              </div>

              {sidebarOpen && (
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 md:hidden"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              )}
            </div>

            
            <div className="p-3">
              <button
                onClick={handleCreateNote}
                className="w-full flex items-center justify-center gap-2 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-xs hover:shadow-md transition-all active:scale-98"
              >
                <Plus className="w-4 h-4" />
                {sidebarOpen && <span>New Document</span>}
              </button>
            </div>

            
            <div className="flex-1 overflow-y-auto px-2 space-y-1">
              <div className="px-3 py-1.5">
                {sidebarOpen && <span className="text-[10px] font-bold text-zinc-400 tracking-wider">DOCUMENTS</span>}
              </div>

              <button
                onClick={() => {
                  setCurrentScreen('dashboard');
                  handleCloseEditor();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-semibold rounded-lg transition-colors ${
                  currentScreen === 'dashboard' && !currentNote && !currentSharedNote
                    ? 'bg-zinc-50 dark:bg-zinc-850 text-indigo-600 dark:text-indigo-400'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-850/50 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                <FileText className="w-4 h-4 flex-shrink-0" />
                {sidebarOpen && <span className="truncate">My Notes</span>}
                {sidebarOpen && notes.length > 0 && (
                  <span className="ml-auto bg-zinc-100 dark:bg-zinc-800 text-zinc-500 text-[10px] px-1.5 py-0.5 rounded-full">
                    {notes.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => {
                  setCurrentScreen('shared');
                  handleCloseEditor();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-semibold rounded-lg transition-colors ${
                  currentScreen === 'shared' && !currentNote && !currentSharedNote
                    ? 'bg-zinc-50 dark:bg-zinc-850 text-indigo-600 dark:text-indigo-400'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-850/50 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                <Share2 className="w-4 h-4 flex-shrink-0" />
                {sidebarOpen && <span className="truncate">Shared with Me</span>}
                {sidebarOpen && sharedNotes.length > 0 && (
                  <span className="ml-auto bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                    {sharedNotes.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => {
                  setCurrentScreen('settings');
                  handleCloseEditor();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-semibold rounded-lg transition-colors ${
                  currentScreen === 'settings' && !currentNote && !currentSharedNote
                    ? 'bg-zinc-50 dark:bg-zinc-850 text-indigo-600 dark:text-indigo-400'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-850/50 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                <Settings className="w-4 h-4 flex-shrink-0" />
                {sidebarOpen && <span className="truncate">Settings & Profile</span>}
              </button>

              
              {sidebarOpen && allUniqueTags.length > 0 && (
                <div className="pt-4 mt-4 border-t border-zinc-100 dark:border-zinc-800">
                  <div className="px-3 py-1 flex items-center justify-between">
                    <span className="text-[10px] font-bold text-zinc-400 tracking-wider">COLLABORATIVE TAGS</span>
                    {selectedTag && (
                      <button
                        onClick={() => setSelectedTag(null)}
                        className="text-[10px] font-bold text-indigo-500 hover:underline"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                  <div className="px-2 pt-1.5 space-y-1">
                    {allUniqueTags.map((tag) => (
                      <button
                        key={tag}
                        onClick={() => {
                          setSelectedTag(selectedTag === tag ? null : tag);
                          setCurrentScreen('dashboard');
                          handleCloseEditor();
                        }}
                        className={`w-full flex items-center gap-2 px-2 py-1 rounded-md text-[11px] font-medium truncate transition-all ${
                          selectedTag === tag
                            ? 'bg-indigo-50 dark:bg-indigo-950/35 text-indigo-600 dark:text-indigo-400 font-semibold border-l-2 border-indigo-500 pl-2'
                            : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-850/30'
                        }`}
                      >
                        <Tag className="w-3 h-3 text-zinc-400 flex-shrink-0" />
                        <span className="truncate flex-1 text-left">{tag}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            
            <div className="p-3 border-t border-zinc-105 dark:border-zinc-850 space-y-2">
              {sidebarOpen && user && (
                <div className="px-2 py-1 flex items-center gap-2 mb-1">
                  <div className="w-7 text-[10px] h-7 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-700 dark:text-zinc-300 font-semibold border border-zinc-200 dark:border-zinc-700">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 truncate">{user.name}</span>
                    <span className="text-[10px] text-zinc-400 truncate">{user.email}</span>
                  </div>
                </div>
              )}

              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={toggleDarkMode}
                  title="Toggle Visual Theme"
                  className="p-2 bg-zinc-50 dark:bg-zinc-950 text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200/50 dark:border-zinc-800 rounded-lg flex-1 flex items-center justify-center transition-colors"
                >
                  {darkMode ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-indigo-500" />}
                </button>
                
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Logout Session"
                  className="p-2 bg-rose-50/50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/50 rounded-lg flex-1 flex items-center justify-center transition-colors border border-rose-100 dark:border-rose-950"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </aside>

          
          <main className="flex-1 flex flex-col min-w-0 relative">
            
            
            <header className="h-14 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-850 flex items-center justify-between px-4 sticky top-0 z-20 transition-colors">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                  className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
                >
                  {sidebarOpen ? <ChevronLeft className="w-5 h-5 animate-pulse" /> : <ChevronRight className="w-5 h-5" />}
                </button>

                
                <div className="flex items-center gap-1.5 text-xs text-zinc-400 font-medium">
                  <span className="hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer" onClick={handleCloseEditor}>NoteFlow</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                  <span className="font-semibold text-zinc-600 dark:text-zinc-300 capitalize">{currentScreen}</span>
                  {(currentNote || currentSharedNote) && (
                    <>
                      <ChevronRight className="w-3.5 h-3.5" />
                      <span className="font-bold text-zinc-800 dark:text-zinc-100 truncate max-w-40">
                        {editTitle || 'Untitled Note'}
                      </span>
                    </>
                  )}
                </div>
              </div>

              
              <div className="flex items-center gap-3 text-xs">
                
                {(currentNote || currentSharedNote) && (
                  <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-zinc-50 dark:bg-zinc-950 rounded-lg border border-zinc-100 dark:border-zinc-800/80">
                    <span className={`w-2 h-2 rounded-full ${
                      saveStatus === 'saved' ? 'bg-emerald-500' : saveStatus === 'saving' ? 'bg-amber-500 animate-ping' : 'bg-rose-500 animate-pulse'
                    }`} />
                    <span className="text-[11px] font-bold text-zinc-500 capitalize tracking-wide">
                      {saveStatus === 'saved' ? 'Synced' : saveStatus === 'saving' ? 'Saving state...' : 'Local Changes'}
                    </span>
                  </div>
                )}

                
                {(currentNote || currentSharedNote) && (
                  <button
                    onClick={handleCloseEditor}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-950 dark:hover:bg-zinc-850 border border-zinc-200/55 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 font-semibold rounded-lg transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Back to workspace
                  </button>
                )}
              </div>
            </header>

            
            <div className="flex-1 overflow-y-auto">
              <AnimatePresence mode="wait">
                
                
                {currentNote || currentSharedNote ? (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="p-4 sm:p-6 md:p-8 max-w-4xl mx-auto w-full transition-all"
                  >
                    
                    <div className="mb-4">
                      <button
                        onClick={handleCloseEditor}
                        className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-white hover:bg-zinc-50 dark:bg-zinc-900 dark:hover:bg-zinc-850 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-200 text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5 text-indigo-500 mr-0.5" />
                        <span>Back to Dashboard</span>
                      </button>
                    </div>

                    
                    {isReadOnly && (
                      <div className="mb-6 p-3 bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200/50 dark:border-blue-900/50 rounded-xl flex items-start gap-2.5 text-blue-800 dark:text-blue-200">
                        <Eye className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <p className="font-bold">Workspace shared with view-only permissions</p>
                          <p className="opacity-80">You can view live revisions, but changes and AI helpers are locked.</p>
                        </div>
                      </div>
                    )}

                    <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-850 rounded-2xl shadow-sm overflow-hidden p-6 md:p-8">
                      
                      
                      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-5 border-b border-zinc-100 dark:border-zinc-800">
                        <div className="flex items-center gap-2 text-xs text-zinc-400 font-semibold">
                          <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                          <span>Updated: {new Date(currentSharedNote ? currentSharedNote.note.updatedAt : currentNote!.updatedAt).toLocaleDateString()}</span>
                          
                          {currentSharedNote && (
                            <span className="ml-2 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/40 dark:border-emerald-800/20 text-emerald-600 dark:text-emerald-400 font-bold px-2 py-0.5 rounded-md uppercase tracking-wider text-[9px]">
                              Shared by {currentSharedNote.sharedBy}
                            </span>
                          )}
                        </div>

                        
                        <div className="flex items-center gap-2">
                          
                          {currentNote && (
                            <button
                              onClick={() => setSharingNote(currentNote)}
                              className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-950 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-xs font-bold text-zinc-700 dark:text-zinc-300 rounded-lg transition-colors hover:border-zinc-300"
                            >
                              <Users className="w-3.5 h-3.5 text-indigo-500" />
                              <span>Collab sharing</span>
                            </button>
                          )}

                          {currentNote && (
                            <button
                              onClick={() => handleDeleteNote(currentNote.id)}
                              className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors"
                              title="Delete Note"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      
                      <div className="space-y-6">
                        
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={editTitle}
                          onChange={handleTitleChange}
                          placeholder="Untitled Note"
                          className="w-full text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 placeholder-zinc-300 dark:placeholder-zinc-700 focus:outline-hidden disabled:opacity-75"
                        />

                        
                        {!isReadOnly && (
                          <div className="bg-zinc-50 dark:bg-zinc-950/60 rounded-xl p-2.5 border border-zinc-100 dark:border-zinc-850 flex flex-wrap items-center gap-2">
                            <span className="text-[10px] uppercase font-bold text-indigo-600 dark:text-indigo-400 tracking-wider flex items-center gap-1 mr-1">
                              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                              Gemini assistant
                            </span>

                            <button
                              onClick={() => handleAIAction('summarize')}
                              disabled={aiLoading}
                              className="px-2.5 py-1.5 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 border border-zinc-200/70 dark:border-zinc-800 rounded-lg transition-colors flex items-center gap-1 disabled:opacity-50"
                            >
                              Summarize note
                            </button>

                            <button
                              onClick={() => handleAIAction('improve')}
                              disabled={aiLoading}
                              className="px-2.5 py-1.5 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 border border-zinc-200/70 dark:border-zinc-800 rounded-lg transition-colors flex items-center gap-1 disabled:opacity-50"
                            >
                              Improve writing
                            </button>

                            <button
                              onClick={() => handleAIAction('extract')}
                              disabled={aiLoading}
                              className="px-2.5 py-1.5 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 border border-zinc-200/70 dark:border-zinc-800 rounded-lg transition-colors flex items-center gap-1 disabled:opacity-50"
                            >
                              Extract action items
                            </button>

                            <button
                              onClick={() => handleAIAction('tags')}
                              disabled={aiLoading}
                              className="px-2.5 py-1.5 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 border border-zinc-200/70 dark:border-zinc-800 rounded-lg transition-colors flex items-center gap-1 disabled:opacity-50"
                            >
                              Generate dynamic tags
                            </button>
                          </div>
                        )}

                        
                        <div className="relative">
                          <textarea
                            disabled={isReadOnly}
                            value={editContent}
                            onChange={handleContentChange}
                            placeholder="Write down ideas, meeting notes, project guidelines... Press Tab to indent, and use AI features to elaborate."
                            className="w-full min-h-[350px] bg-transparent text-sm py-2 text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 focus:outline-hidden resize-y leading-relaxed font-normal whitespace-pre-wrap"
                          />
                        </div>

                        
                        <div className="pt-6 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center gap-2">
                          <div className="flex items-center gap-1 text-[11px] font-bold text-zinc-400 tracking-wider">
                            <Tag className="w-3.5 h-3.5" />
                            <span>TAGS:</span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {editTags.map((t) => (
                              <span
                                key={t}
                                className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-250/50 dark:border-zinc-800 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 rounded-md"
                              >
                                {t}
                                {!isReadOnly && (
                                  <button
                                    onClick={() => handleRemoveTag(t)}
                                    className="p-0.5 text-zinc-400 hover:text-rose-500 transition-colors"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                )}
                              </span>
                            ))}

                            
                            {!isReadOnly && (
                              <form onSubmit={handleAddTag} className="inline-block">
                                <input
                                  type="text"
                                  placeholder="+ Add Tag"
                                  value={newTagInput}
                                  onChange={(e) => setNewTagInput(e.target.value)}
                                  className="px-2 py-0.5 bg-transparent border-b border-dashed border-zinc-300 dark:border-zinc-800 text-[11px] text-zinc-600 dark:text-zinc-400 focus:outline-hidden focus:border-indigo-500 focus:text-zinc-900 dark:focus:text-zinc-100 w-20"
                                />
                              </form>
                            )}
                          </div>
                        </div>

                      </div>
                    </div>
                  </motion.div>
                ) : (

                  
                  <motion.div
                    key={currentScreen}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto w-full space-y-6"
                  >
                    
                    
                    {currentScreen === 'dashboard' && (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100">
                            {selectedTag ? `Tagged: "${selectedTag}"` : 'My Workspace'}
                          </h1>
                          <p className="text-xs text-zinc-400 mt-1">Manage, write, and auto-save documents seamlessly</p>
                        </div>

                        
                        <div className="flex flex-wrap items-center gap-3">
                          
                          
                          <div className="relative w-full max-w-64 sm:w-60">
                            <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-400" />
                            <input
                              type="text"
                              placeholder="Search notes..."
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                              className="w-full pl-9 pr-4 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs placeholder-zinc-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                            />
                          </div>

                          
                          {selectedTag && (
                            <button
                              onClick={() => setSelectedTag(null)}
                              className="px-3 py-2 bg-indigo-50 dark:bg-indigo-950 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 font-bold rounded-lg text-xs hover:bg-indigo-100 transition-colors"
                            >
                              Reset filter
                            </button>
                          )}

                          
                          <div className="p-0.5 bg-zinc-105 dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-800 rounded-lg flex gap-1">
                            <button
                              onClick={() => setViewMode('grid')}
                              className={`p-1.5 rounded-md ${
                                viewMode === 'grid' ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-xs' : 'text-zinc-400 hover:text-zinc-600'
                              }`}
                            >
                              <Grid className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setViewMode('list')}
                              className={`p-1.5 rounded-md ${
                                viewMode === 'list' ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-xs' : 'text-zinc-400 hover:text-zinc-600'
                              }`}
                            >
                              <List className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {currentScreen === 'shared' && (
                      <div>
                        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100">Shared Workspace</h1>
                        <p className="text-xs text-zinc-400 mt-1">Review, append, and co-author note collections</p>
                      </div>
                    )}

                    
                    {currentScreen === 'dashboard' && (
                      <div>
                        {loadingNotes ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                            {[1, 2, 3].map((n) => (
                              <div key={n} className="h-44 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 space-y-3 animate-pulse">
                                <div className="h-4 bg-zinc-200 dark:bg-zinc-850 rounded-md w-3/4" />
                                <div className="h-3 bg-zinc-200 dark:bg-zinc-850 rounded-md" />
                                <div className="h-3 bg-zinc-200 dark:bg-zinc-850 rounded-md w-5/6" />
                              </div>
                            ))}
                          </div>
                        ) : getFilteredNotes().length === 0 ? (
                          <div className="flex flex-col items-center justify-center p-12 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-850/60 max-w-md mx-auto text-center space-y-4">
                            <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950/40 rounded-full flex items-center justify-center text-indigo-500">
                              <FileText className="w-6 h-6 animate-pulse" />
                            </div>
                            <div>
                              <h3 className="font-bold text-zinc-950 dark:text-zinc-100">No documents matches</h3>
                              <p className="text-xs text-zinc-400 mt-1">
                                {searchQuery || selectedTag ? 'Try broadening your text search filter query parameters.' : 'Your personal creative digital brain is empty! Create your first note.'}
                              </p>
                            </div>
                            {!searchQuery && !selectedTag && (
                              <button
                                onClick={handleCreateNote}
                                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs rounded-xl shadow-xs transition-colors"
                              >
                                Create Note
                              </button>
                            )}
                          </div>
                        ) : viewMode === 'grid' ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                            {getFilteredNotes().map((note) => (
                              <div
                                key={note.id}
                                onClick={() => handleSelectNote(note)}
                                className="group relative h-44 bg-white hover:bg-zinc-50/50 dark:bg-zinc-900 dark:hover:bg-zinc-850/40 border border-zinc-200 dark:border-zinc-850 rounded-2xl p-5 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 shadow-xs hover:border-indigo-500/30 cursor-pointer"
                              >
                                <div className="space-y-2 min-w-0">
                                  <div className="flex items-start justify-between gap-2">
                                    <h3 className="font-bold text-zinc-950 dark:text-zinc-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 truncate text-sm">
                                      {note.title || 'Untitled note'}
                                    </h3>
                                    
                                    
                                    <button
                                      onClick={(e) => handleDeleteNote(note.id, e)}
                                      className="p-1 opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-rose-500 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all ml-1 flex-shrink-0"
                                      title="Delete note"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>

                                  <p className="text-xs text-zinc-400 line-clamp-3 leading-relaxed font-normal">
                                    {note.content || <span className="italic opacity-60">Empty canvas document description...</span>}
                                  </p>
                                </div>

                                <div className="flex items-center justify-between text-[11px] text-zinc-400 mt-2 border-t border-zinc-100/50 dark:border-zinc-810 pt-2 flex-wrap gap-1.5">
                                  <span className="font-medium">{new Date(note.updatedAt).toLocaleDateString()}</span>
                                  
                                  {note.tags && note.tags.length > 0 && (
                                    <div className="flex gap-1 overflow-hidden max-w-32">
                                      {note.tags.slice(0, 2).map((t) => (
                                        <span key={t} className="bg-zinc-50 dark:bg-zinc-950 text-indigo-500 text-[10px] font-bold px-1.5 py-0.5 rounded-md truncate max-w-16">
                                          {t}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          
                          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-2xl overflow-hidden divide-y divide-zinc-100 dark:divide-zinc-850">
                            {getFilteredNotes().map((note) => (
                              <div
                                key={note.id}
                                onClick={() => handleSelectNote(note)}
                                className="p-4 flex items-center justify-between hover:bg-zinc-50/50 dark:hover:bg-zinc-850/40 transition-colors cursor-pointer group"
                              >
                                <div className="flex items-center gap-3.5 min-w-0 flex-1 pr-4">
                                  <FileText className="w-4 h-4 text-zinc-400 flex-shrink-0" />
                                  <div className="min-w-0 space-y-0.5">
                                    <h3 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 truncate">
                                      {note.title || 'Untitled Note'}
                                    </h3>
                                    <p className="text-[11px] text-zinc-400 truncate max-w-sm">
                                      {note.content || 'Write something creative...'}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-4 text-xs text-zinc-400 flex-shrink-0">
                                  {note.tags && note.tags.length > 0 && (
                                    <div className="hidden md:flex gap-1">
                                      {note.tags.slice(0, 3).map((t) => (
                                        <span key={t} className="bg-zinc-50 dark:bg-zinc-950 text-indigo-500 text-[10px] px-1.5 py-0.5 rounded-md">
                                          {t}
                                        </span>
                                      ))}
                                    </div>
                                  )}

                                  <span className="hidden sm:inline font-medium">{new Date(note.updatedAt).toLocaleDateString()}</span>
                                  
                                  <button
                                    onClick={(e) => handleDeleteNote(note.id, e)}
                                    className="p-1 opacity-0 group-hover:opacity-100 hover:bg-rose-50 dark:hover:bg-rose-955 rounded-md text-zinc-400 hover:text-rose-500 transition-all"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    
                    {currentScreen === 'shared' && (
                      <div>
                        {loadingShared ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                            {[1, 2].map((n) => (
                              <div key={n} className="h-44 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 space-y-3 animate-pulse" />
                            ))}
                          </div>
                        ) : getFilteredSharedNotes().length === 0 ? (
                          <div className="flex flex-col items-center justify-center p-12 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-850/60 max-w-md mx-auto text-center space-y-4">
                            <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950/40 rounded-full flex items-center justify-center text-emerald-500">
                              <Share2 className="w-6 h-6 animate-bounce" />
                            </div>
                            <div>
                              <h3 className="font-bold text-zinc-950 dark:text-zinc-100">No Shared Notes</h3>
                              <p className="text-xs text-zinc-400 mt-1">
                                Workspace documents shared with you by other Registered NoteFlow members will display here.
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                            {getFilteredSharedNotes().map((shared) => (
                              <div
                                key={shared.note.id}
                                onClick={() => handleSelectSharedNote(shared)}
                                className="group relative h-44 bg-white hover:bg-zinc-50/50 dark:bg-zinc-900 dark:hover:bg-zinc-850/45 border border-zinc-200 dark:border-zinc-850 rounded-2xl p-5 flex flex-col justify-between transition-all hover:-translate-y-1 shadow-xs hover:border-emerald-500/30 cursor-pointer"
                              >
                                <div className="space-y-2 min-w-0">
                                  <div className="flex items-center justify-between gap-2.5">
                                    <h3 className="font-bold text-zinc-950 dark:text-zinc-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 truncate text-sm">
                                      {shared.note.title || 'Untitled shared document'}
                                    </h3>
                                    
                                    <div className="text-[9px] uppercase font-semibold tracking-wider bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-1.5 py-0.5 rounded-md flex items-center gap-1">
                                      {shared.permission === 'edit' ? (
                                        <>
                                          <Edit3 className="w-2.5 h-2.5 text-amber-500 animate-pulse" />
                                          <span className="text-amber-500">Edit</span>
                                        </>
                                      ) : (
                                        <>
                                          <Eye className="w-2.5 h-2.5 text-blue-500" />
                                          <span className="text-blue-500">View</span>
                                        </>
                                      )}
                                    </div>
                                  </div>

                                  <p className="text-xs text-zinc-400 line-clamp-3 leading-relaxed font-normal">
                                    {shared.note.content || <span className="italic opacity-60">Shared content description blank...</span>}
                                  </p>
                                </div>

                                <div className="flex items-center justify-between text-[11px] text-zinc-400 mt-2 border-t border-zinc-100/50 dark:border-zinc-805 pt-2 flex-wrap gap-1.5">
                                  <span className="font-medium text-[10px]">Owner: {shared.sharedBy}</span>
                                  {shared.note.tags && shared.note.tags.length > 0 && (
                                    <span className="bg-zinc-50 dark:bg-zinc-950 text-indigo-500 text-[9px] px-1.5 py-0.5 rounded-md font-bold max-w-16 truncate">
                                      {shared.note.tags[0]}
                                    </span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    
                    {currentScreen === 'settings' && (
                      <div className="max-w-xl mx-auto space-y-6">
                        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-2xl shadow-xs overflow-hidden">
                          
                          <div className="p-6 border-b border-zinc-100 /55 dark:border-zinc-800 flex items-center gap-3">
                            <div className="w-10 h-10 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl flex items-center justify-center text-indigo-500">
                              <User className="w-5 h-5 animate-bounce" />
                            </div>
                            <div>
                              <h2 className="font-extrabold text-zinc-900 dark:text-zinc-100">User Profile Workspace</h2>
                              <p className="text-[11px] text-zinc-400">Review credential keys, sessions, and database structure</p>
                            </div>
                          </div>

                          <div className="p-6 space-y-4 text-xs font-normal">
                            <div className="grid grid-cols-3 gap-2 py-2.5 border-b border-zinc-100/60 dark:border-zinc-810/30">
                              <span className="text-zinc-400 font-semibold uppercase tracking-wider text-[10px]">REGISTRATION NAME</span>
                              <span className="col-span-2 text-zinc-800 dark:text-zinc-200 font-bold">{user?.name}</span>
                            </div>

                            <div className="grid grid-cols-3 gap-2 py-2.5 border-b border-zinc-105-60 dark:border-zinc-810/30">
                              <span className="text-zinc-400 font-semibold uppercase tracking-wider text-[10px]">LOGIN EMAIL</span>
                              <span className="col-span-2 text-zinc-800 dark:text-zinc-200 font-semibold">{user?.email}</span>
                            </div>

                            <div className="grid grid-cols-3 gap-2 py-2.5">
                              <span className="text-zinc-400 font-semibold uppercase tracking-wider text-[10px]">VERIFIED ID</span>
                              <span className="col-span-2 font-mono text-zinc-500 select-all truncate">{user?.id}</span>
                            </div>
                          </div>
                        </div>

                        
                        <div className="bg-zinc-100/60 dark:bg-zinc-900/40 border border-dashed border-zinc-250 dark:border-zinc-800 rounded-2xl p-5 space-y-3">
                          <h3 className="text-xs font-extrabold flex items-center gap-1.5 text-zinc-800 dark:text-zinc-200">
                            <Sparkles className="w-4 h-4 text-indigo-500 animate-pulse" />
                            About Gemini AI note summary engine
                          </h3>
                          <p className="text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                            NoteFlow connects directly to the Google Gemini model endpoints in real-time, executing high-quality data summarizing, extraction, structural writing, and automated metadata key tagging securely.
                          </p>
                          <div className="text-[10px] text-zinc-400 font-mono">
                            Model selection: gemini-3.5-flash
                          </div>
                        </div>
                      </div>
                    )}

                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </main>

          
          <AnimatePresence>
            {isAiPanelOpen && (
              <motion.div
                initial={{ opacity: 0, x: 100 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 100 }}
                className="w-80 border-l border-zinc-200 dark:border-zinc-850 bg-white dark:bg-zinc-900 flex flex-col z-40 relative flex-shrink-0"
              >
                
                <div className="p-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 font-bold">
                    <Sparkles className="w-4 h-4 text-indigo-500 animate-spin" />
                    <span className="text-xs uppercase tracking-wide">Gemini elaborator</span>
                  </div>
                  
                  <button
                    onClick={() => setIsAiPanelOpen(false)}
                    className="p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-850"
                  >
                    <X className="w-4.5 h-4.5" />
                  </button>
                </div>

                
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {aiLoading ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center space-y-3">
                      <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin" />
                      <div>
                        <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200">Asking Gemini AI Assistant...</p>
                        <p className="text-[10px] text-zinc-400 mt-1">Applying real-time summarization model</p>
                      </div>
                    </div>
                  ) : aiOutput ? (
                    <div className="space-y-4">
                      <div className="bg-zinc-55 dark:bg-zinc-950 p-3 rounded-xl border border-zinc-100 dark:border-zinc-850">
                        <span className="text-[9px] uppercase font-bold tracking-widest text-indigo-500">ACTION EXECUTED</span>
                        <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200 capitalize mt-0.5">{aiActionType}</p>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-zinc-400">GENERATED OUTPUT</label>
                        <div className="bg-zinc-50 dark:bg-zinc-950 p-4 border border-zinc-200/50 dark:border-zinc-800 rounded-xl max-h-96 overflow-y-auto">
                          <p className="text-xs text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap leading-relaxed">
                            {aiOutput}
                          </p>
                        </div>
                      </div>

                      
                      <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
                        <span className="text-[10px] font-bold text-zinc-400">INTEGRATION WORKFLOW</span>
                        
                        {aiActionType === 'tags' ? (
                          <button
                            onClick={() => handleApplyAIOutput('tags')}
                            className="w-full flex items-center justify-center gap-2 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-xs active:scale-98"
                          >
                            <Tag className="w-3.5 h-3.5" />
                            Use tags in document
                          </button>
                        ) : (
                          <>
                            <button
                              onClick={() => handleApplyAIOutput('replace')}
                              className="w-full flex items-center justify-center gap-2 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-xs active:scale-98"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Replace full sheet content
                            </button>

                            <button
                              onClick={() => handleApplyAIOutput('append')}
                              className="w-full flex items-center justify-center gap-2 py-2 bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-950 dark:hover:bg-zinc-850 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 font-semibold text-xs rounded-xl transition-all"
                            >
                              <CornerDownRight className="w-3.5 h-3.5 text-zinc-500" />
                              Append target output underneath
                            </button>
                          </>
                        )}

                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(aiOutput || '');
                            addToast('Copied to clipboard!', 'success');
                          }}
                          className="w-full flex items-center justify-center gap-2 py-2 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 text-xs font-semibold"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          Copy text instead
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-10 text-zinc-400 text-xs text-normal">
                      No live telemetry logs received.
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          
          <AnimatePresence>
            {sharingNote && (
              <ShareModal
                note={sharingNote}
                onClose={() => setSharingNote(null)}
                addToast={addToast}
              />
            )}
          </AnimatePresence>

          
          <AnimatePresence>
            {noteIdToDelete && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.35 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setNoteIdToDelete(null)}
                  className="absolute inset-0 bg-black"
                />

                
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 15 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 15 }}
                  className="relative w-full max-w-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xl overflow-hidden p-6 z-10"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-full bg-rose-50 dark:bg-rose-950/40 border border-rose-150 dark:border-rose-900/50 flex items-center justify-center text-rose-600 dark:text-rose-400 flex-shrink-0">
                      <AlertCircle className="w-5 h-5 animate-pulse" />
                    </div>
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                        Permanently Delete Note?
                      </h3>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-normal font-normal">
                        This action cannot be undone. All active collaborators will immediately lose real-time shared workspace access to this document.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2.5 mt-6">
                    <button
                      onClick={() => setNoteIdToDelete(null)}
                      className="px-3.5 py-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-950 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleConfirmDelete}
                      className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
                    >
                      Delete Note
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

        </div>
      )}

    </div>
  );
}
