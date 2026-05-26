import { Note, User, AuthResponse, SharedNoteResult, AIResponse } from '../types';

let token: string | null = typeof window !== 'undefined' ? localStorage.getItem('noteflow_token') : null;

export const setAuthToken = (newToken: string | null) => {
  token = newToken;
  if (typeof window !== 'undefined') {
    if (newToken) {
      localStorage.setItem('noteflow_token', newToken);
    } else {
      localStorage.removeItem('noteflow_token');
    }
  }
};

export const getAuthToken = () => token;

export const getSavedUser = (): User | null => {
  if (typeof window !== 'undefined') {
    const userStr = localStorage.getItem('noteflow_user');
    if (userStr) {
      try {
        return JSON.parse(userStr);
      } catch (e) {
        return null;
      }
    }
  }
  return null;
};

export const setSavedUser = (user: User | null) => {
  if (typeof window !== 'undefined') {
    if (user) {
      localStorage.setItem('noteflow_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('noteflow_user');
    }
  }
};

async function apiFetch(endpoint: string, options: any = {}) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(endpoint, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type');
  const isJson = contentType && contentType.includes('application/json');

  if (!response.ok) {
    if (isJson) {
      const data = await response.json();
      throw new Error(data.error || `Request failed with status ${response.status}`);
    } else {
      throw new Error(`Server returned status ${response.status} when requesting NoteFlow backend.`);
    }
  }

  if (isJson) {
    return response.json();
  }
  
  return response.text();
}

export const api = {
  
  async register(email: string, name: string, password: string): Promise<AuthResponse> {
    const res = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, name, password }),
    });
    setAuthToken(res.token);
    setSavedUser(res.user);
    return res;
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    const res = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(res.token);
    setSavedUser(res.user);
    return res;
  },

  async checkMe(): Promise<User> {
    const res = await apiFetch('/api/auth/me');
    setSavedUser(res.user);
    return res.user;
  },

  logout() {
    setAuthToken(null);
    setSavedUser(null);
  },

  
  async getNotes(): Promise<Note[]> {
    return apiFetch('/api/notes');
  },

  async createNote(title: string, content: string, tags: string[] = []): Promise<Note> {
    return apiFetch('/api/notes', {
      method: 'POST',
      body: JSON.stringify({ title, content, tags }),
    });
  },

  async updateNote(id: string, title: string, content: string, tags: string[]): Promise<Note> {
    return apiFetch(`/api/notes/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ title, content, tags }),
    });
  },

  async deleteNote(id: string): Promise<{ success: boolean }> {
    return apiFetch(`/api/notes/${id}`, {
      method: 'DELETE',
    });
  },

  
  async shareNote(id: string, email: string, permission: 'view' | 'edit'): Promise<{ success: boolean; share: any }> {
    return apiFetch(`/api/notes/${id}/share`, {
      method: 'POST',
      body: JSON.stringify({ email, permission }),
    });
  },

  async getNoteShares(id: string): Promise<any[]> {
    return apiFetch(`/api/notes/${id}/shares`);
  },

  async getSharedNotes(): Promise<SharedNoteResult[]> {
    return apiFetch('/api/notes/shared');
  },

  
  async runAIAssistant(action: 'summarize' | 'improve' | 'extract' | 'tags', content: string, noteId?: string): Promise<AIResponse> {
    return apiFetch('/api/ai/action', {
      method: 'POST',
      body: JSON.stringify({ action, content, noteId }),
    });
  },
};
