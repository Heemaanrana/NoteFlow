import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Send, Eye, Edit2, Users, AlertCircle, Loader } from 'lucide-react';
import { api } from '../lib/api';
import { Note } from '../types';

interface ShareModalProps {
  note: Note;
  onClose: () => void;
  addToast: (text: string, type: 'success' | 'error') => void;
}

export default function ShareModal({ note, onClose, addToast }: ShareModalProps) {
  const [email, setEmail] = useState('');
  const [permission, setPermission] = useState<'view' | 'edit'>('view');
  const [loading, setLoading] = useState(false);
  const [shares, setShares] = useState<any[]>([]);
  const [loadingShares, setLoadingShares] = useState(false);

  const fetchShares = async () => {
    setLoadingShares(true);
    try {
      const data = await api.getNoteShares(note.id);
      setShares(data);
    } catch (e: any) {
      console.error('Failed to fetch shares:', e);
      addToast(e.message || 'Failed to retrieve active collaborators.', 'error');
    } finally {
      setLoadingShares(false);
    }
  };

  useEffect(() => {
    fetchShares();
  }, [note.id]);

  const handleShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setLoading(true);
    try {
      const result = await api.shareNote(note.id, email.trim(), permission);
      addToast(`Successfully shared with ${email.trim()}!`, 'success');
      setEmail('');
      fetchShares(); 
    } catch (e: any) {
      addToast(e.message || 'Failed to share note.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden"
      >
        
        <div className="flex items-center justify-between p-5 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-500" />
            <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 text-lg">Share Note</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        
        <div className="bg-zinc-50 dark:bg-zinc-950 px-5 py-3 border-b border-zinc-100 dark:border-zinc-800">
          <span className="text-xs text-zinc-400 font-medium">SHARING NOTE</span>
          <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 truncate mt-0.5">{note.title || 'Untitled note'}</p>
        </div>

        
        <div className="p-5 space-y-6">
          
          <form onSubmit={handleShare} className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">REGISTERED EMAIL</label>
              <div className="flex gap-2">
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="flex-1 px-4 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-800 dark:text-zinc-100 text-sm placeholder-zinc-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                />
                
                
                <select
                  value={permission}
                  onChange={(e) => setPermission(e.target.value as 'view' | 'edit')}
                  className="px-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-700 dark:text-zinc-200 text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30"
                >
                  <option value="view">Can View</option>
                  <option value="edit">Can Edit</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !email.trim()}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 disabled:cursor-not-allowed text-white font-medium text-sm rounded-xl transition-all shadow-md active:scale-98"
            >
              {loading ? (
                <Loader className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              Send Invitation
            </button>
          </form>

          
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">ACTIVE COLLABORATORS</span>
              <span className="text-xs text-zinc-400">{shares.length} active</span>
            </div>

            <div className="max-h-44 overflow-y-auto space-y-2 pr-1">
              {loadingShares ? (
                <div className="flex items-center justify-center py-6 text-zinc-400 text-xs gap-1.5">
                  <Loader className="w-4 h-4 animate-spin text-zinc-500" />
                  Loading sharing status...
                </div>
              ) : shares.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-6 text-zinc-400 dark:text-zinc-500 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 text-center px-4">
                  <AlertCircle className="w-5 h-5 mb-1.5 text-zinc-300 dark:text-zinc-700" />
                  <p className="text-xs font-semibold">Not shared yet</p>
                  <p className="text-[10px] text-zinc-400/80">Only you can view and edit this space.</p>
                </div>
              ) : (
                shares.map((share) => (
                  <div
                    key={share.id}
                    className="flex items-center justify-between p-3 bg-zinc-50 dark:bg-zinc-950/40 rounded-xl border border-zinc-100 dark:border-zinc-800/60"
                  >
                    <div className="flex flex-col min-w-0 pr-2">
                      <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 truncate">{share.sharedWithEmail}</span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0 text-zinc-400 bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-lg px-2 py-1 text-[10px] font-semibold uppercase tracking-wider">
                      {share.permission === 'edit' ? (
                        <>
                          <Edit2 className="w-3 h-3 text-amber-500" />
                          <span className="text-amber-600 dark:text-amber-400">Can Edit</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3 h-3 text-blue-500" />
                          <span className="text-blue-600 dark:text-blue-400">Can View</span>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        
        <div className="bg-zinc-50 dark:bg-zinc-950 px-5 py-3 border-t border-zinc-100 dark:border-zinc-850 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-white hover:bg-zinc-100 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300 rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </motion.div>
    </div>
  );
}
