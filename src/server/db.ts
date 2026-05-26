import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { neon } from '@neondatabase/serverless';

export interface User {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  userId: string;
}

export interface SharedNote {
  id: string;
  noteId: string;
  sharedByUserId: string;
  sharedWithEmail: string;
  permission: 'view' | 'edit';
}


const fallbackFilePath = path.join(process.cwd(), 'noteflow_db_fallback.json');

function isPostgresEnabled(): boolean {
  return !!process.env.DATABASE_URL;
}

function readFallbackDb(): { users: User[]; notes: Note[]; sharedNotes: SharedNote[] } {
  try {
    if (fs.existsSync(fallbackFilePath)) {
      const data = fs.readFileSync(fallbackFilePath, 'utf8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Failed to read local fallback database state:', err);
  }
  return { users: [], notes: [], sharedNotes: [] };
}

function writeFallbackDb(data: { users: User[]; notes: Note[]; sharedNotes: SharedNote[] }) {
  try {
    const parentDir = path.dirname(fallbackFilePath);
    if (!fs.existsSync(parentDir)) {
      fs.mkdirSync(parentDir, { recursive: true });
    }
    fs.writeFileSync(fallbackFilePath, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to persist local fallback database state:', err);
  }
}

let sqlClient: any = null;
let schemaInitialized = false;

function getSql() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL environment variable is not defined. Please configure DATABASE_URL connection string in your environment secrets or .env file before executing queries.');
  }
  if (!sqlClient) {
    sqlClient = neon(databaseUrl);
  }
  return sqlClient;
}

async function ensureSchema() {
  if (!isPostgresEnabled()) {
    
    return;
  }
  if (schemaInitialized) return;
  const sql = getSql();
  try {
    
    await sql`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(255) PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        password_hash VARCHAR(255) NOT NULL
      );
    `;

    
    await sql`
      CREATE TABLE IF NOT EXISTS notes (
        id VARCHAR(255) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        content TEXT NOT NULL,
        tags TEXT[] NOT NULL DEFAULT '{}',
        created_at VARCHAR(255) NOT NULL,
        updated_at VARCHAR(255) NOT NULL,
        user_id VARCHAR(255) NOT NULL REFERENCES users(id) ON DELETE CASCADE
      );
    `;

    
    await sql`
      CREATE TABLE IF NOT EXISTS shared_notes (
        id VARCHAR(255) PRIMARY KEY,
        note_id VARCHAR(255) NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
        shared_by_user_id VARCHAR(255) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        shared_with_email VARCHAR(255) NOT NULL,
        permission VARCHAR(50) NOT NULL
      );
    `;

    schemaInitialized = true;
    console.log('Neon Postgres tables synchronized and ready.');
  } catch (error: any) {
    console.error('Failed to initialize database schema dynamically on Neon Postgres:', error);
    throw new Error(`Database connection failed: ${error?.message || error}. Please ensure your DATABASE_URL environment secret is set correctly.`);
  }
}

function mapRowToHtmlUser(row: any): User {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    passwordHash: row.password_hash,
  };
}

function mapRowToHtmlNote(row: any): Note {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    tags: row.tags || [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    userId: row.user_id,
  };
}

function mapRowToHtmlSharedNote(row: any): SharedNote {
  return {
    id: row.id,
    noteId: row.note_id,
    sharedByUserId: row.shared_by_user_id,
    sharedWithEmail: row.shared_with_email,
    permission: row.permission,
  };
}

class DatabaseStore {
  
  hashPassword(password: string): string {
    return crypto.createHash('sha256').update(password + '_salt_noteflow_!').digest('hex');
  }

  
  async createUser(email: string, password: string, name: string): Promise<User> {
    const formattedEmail = email.trim().toLowerCase();

    if (!isPostgresEnabled()) {
      const data = readFallbackDb();
      if (data.users.some((u) => u.email === formattedEmail)) {
        throw new Error('User with this email already exists');
      }

      const newUser: User = {
        id: crypto.randomUUID(),
        email: formattedEmail,
        name: name.trim(),
        passwordHash: this.hashPassword(password),
      };

      data.users.push(newUser);
      writeFallbackDb(data);
      return newUser;
    }

    await ensureSchema();
    const sql = getSql();

    
    const existing = await sql`SELECT id FROM users WHERE email = ${formattedEmail}`;
    if (existing && existing.length > 0) {
      throw new Error('User with this email already exists');
    }

    const newUser: User = {
      id: crypto.randomUUID(),
      email: formattedEmail,
      name: name.trim(),
      passwordHash: this.hashPassword(password),
    };

    await sql`
      INSERT INTO users (id, email, name, password_hash) 
      VALUES (${newUser.id}, ${newUser.email}, ${newUser.name}, ${newUser.passwordHash})
    `;

    return newUser;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const formattedEmail = email.trim().toLowerCase();

    if (!isPostgresEnabled()) {
      const data = readFallbackDb();
      return data.users.find((u) => u.email === formattedEmail);
    }

    await ensureSchema();
    const sql = getSql();
    const rows = await sql`SELECT * FROM users WHERE email = ${formattedEmail}`;
    if (!rows || rows.length === 0) return undefined;
    return mapRowToHtmlUser(rows[0]);
  }

  async getUserById(id: string): Promise<User | undefined> {
    if (!isPostgresEnabled()) {
      const data = readFallbackDb();
      return data.users.find((u) => u.id === id);
    }

    await ensureSchema();
    const sql = getSql();
    const rows = await sql`SELECT * FROM users WHERE id = ${id}`;
    if (!rows || rows.length === 0) return undefined;
    return mapRowToHtmlUser(rows[0]);
  }

  
  async getNotesByUserId(userId: string): Promise<Note[]> {
    if (!isPostgresEnabled()) {
      const data = readFallbackDb();
      return data.notes.filter((n) => n.userId === userId);
    }

    await ensureSchema();
    const sql = getSql();
    const rows = await sql`SELECT * FROM notes WHERE user_id = ${userId}`;
    return rows.map(mapRowToHtmlNote);
  }

  async getNoteById(noteId: string): Promise<Note | undefined> {
    if (!isPostgresEnabled()) {
      const data = readFallbackDb();
      return data.notes.find((n) => n.id === noteId);
    }

    await ensureSchema();
    const sql = getSql();
    const rows = await sql`SELECT * FROM notes WHERE id = ${noteId}`;
    if (!rows || rows.length === 0) return undefined;
    return mapRowToHtmlNote(rows[0]);
  }

  async createNote(userId: string, title: string, content: string, tags: string[]): Promise<Note> {
    const now = new Date().toISOString();
    const newNote: Note = {
      id: crypto.randomUUID(),
      title: title || 'Untitled Note',
      content: content || '',
      tags: tags || [],
      createdAt: now,
      updatedAt: now,
      userId,
    };

    if (!isPostgresEnabled()) {
      const data = readFallbackDb();
      data.notes.push(newNote);
      writeFallbackDb(data);
      return newNote;
    }

    await ensureSchema();
    const sql = getSql();

    await sql`
      INSERT INTO notes (id, title, content, tags, created_at, updated_at, user_id) 
      VALUES (${newNote.id}, ${newNote.title}, ${newNote.content}, ${newNote.tags}, ${newNote.createdAt}, ${newNote.updatedAt}, ${newNote.userId})
    `;

    return newNote;
  }

  async updateNote(noteId: string, userId: string, updates: { title?: string; content?: string; tags?: string[] }): Promise<Note> {
    if (!isPostgresEnabled()) {
      const data = readFallbackDb();
      const index = data.notes.findIndex((n) => n.id === noteId);
      if (index === -1) {
        throw new Error('Note not found');
      }

      const note = data.notes[index];
      const isOwner = note.userId === userId;
      const canEdit = isOwner || await this.hasEditPermission(noteId, userId);

      if (!canEdit) {
        throw new Error('Insufficient permissions to edit this note');
      }

      const updatedNote: Note = {
        ...note,
        ...updates,
        updatedAt: new Date().toISOString(),
      };

      data.notes[index] = updatedNote;
      writeFallbackDb(data);
      return updatedNote;
    }

    await ensureSchema();
    const sql = getSql();

    const note = await this.getNoteById(noteId);
    if (!note) {
      throw new Error('Note not found');
    }

    
    const isOwner = note.userId === userId;
    const canEdit = isOwner || await this.hasEditPermission(noteId, userId);

    if (!canEdit) {
      throw new Error('Insufficient permissions to edit this note');
    }

    const updatedNote: Note = {
      ...note,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    await sql`
      UPDATE notes 
      SET title = ${updatedNote.title}, content = ${updatedNote.content}, tags = ${updatedNote.tags}, updated_at = ${updatedNote.updatedAt} 
      WHERE id = ${noteId}
    `;

    return updatedNote;
  }

  async deleteNote(noteId: string, userId: string): Promise<void> {
    if (!isPostgresEnabled()) {
      const data = readFallbackDb();
      const note = data.notes.find((n) => n.id === noteId);
      if (!note) {
        throw new Error('Note not found');
      }

      if (note.userId !== userId) {
        throw new Error('Only the owner can delete this note');
      }

      data.notes = data.notes.filter((n) => n.id !== noteId);
      data.sharedNotes = data.sharedNotes.filter((sn) => sn.noteId !== noteId);
      writeFallbackDb(data);
      return;
    }

    await ensureSchema();
    const sql = getSql();

    const note = await this.getNoteById(noteId);
    if (!note) {
      throw new Error('Note not found');
    }

    if (note.userId !== userId) {
      throw new Error('Only the owner can delete this note');
    }

    
    await sql`DELETE FROM notes WHERE id = ${noteId}`;
  }

  
  async shareNote(noteId: string, sharedByUserId: string, targetEmail: string, permission: 'view' | 'edit'): Promise<SharedNote> {
    if (!isPostgresEnabled()) {
      const data = readFallbackDb();
      const note = data.notes.find((n) => n.id === noteId);
      if (!note) {
        throw new Error('Note not found');
      }
      if (note.userId !== sharedByUserId) {
        throw new Error('Only the owner can share this note');
      }

      const formattedEmail = targetEmail.trim().toLowerCase();
      const targetUser = data.users.find((u) => u.email === formattedEmail);
      if (!targetUser) {
        throw new Error('User to share with not found. They must first create a NoteFlow account.');
      }

      if (targetUser.id === sharedByUserId) {
        throw new Error('You cannot share a note with yourself');
      }

      
      data.sharedNotes = data.sharedNotes.filter((sn) => !(sn.noteId === noteId && sn.sharedWithEmail === formattedEmail));

      const share: SharedNote = {
        id: crypto.randomUUID(),
        noteId,
        sharedByUserId,
        sharedWithEmail: formattedEmail,
        permission,
      };

      data.sharedNotes.push(share);
      writeFallbackDb(data);
      return share;
    }

    await ensureSchema();
    const sql = getSql();

    const note = await this.getNoteById(noteId);
    if (!note) {
      throw new Error('Note not found');
    }
    if (note.userId !== sharedByUserId) {
      throw new Error('Only the owner can share this note');
    }

    const formattedEmail = targetEmail.trim().toLowerCase();
    const targetUser = await this.getUserByEmail(formattedEmail);
    if (!targetUser) {
      throw new Error('User to share with not found. They must first create a NoteFlow account.');
    }

    if (targetUser.id === sharedByUserId) {
      throw new Error('You cannot share a note with yourself');
    }

    
    await sql`DELETE FROM shared_notes WHERE note_id = ${noteId} AND shared_with_email = ${formattedEmail}`;

    const share: SharedNote = {
      id: crypto.randomUUID(),
      noteId,
      sharedByUserId,
      sharedWithEmail: formattedEmail,
      permission,
    };

    await sql`
      INSERT INTO shared_notes (id, note_id, shared_by_user_id, shared_with_email, permission) 
      VALUES (${share.id}, ${share.noteId}, ${share.sharedByUserId}, ${share.sharedWithEmail}, ${share.permission})
    `;

    return share;
  }

  async getSharesForNote(noteId: string): Promise<SharedNote[]> {
    if (!isPostgresEnabled()) {
      const data = readFallbackDb();
      return data.sharedNotes.filter((sn) => sn.noteId === noteId);
    }

    await ensureSchema();
    const sql = getSql();
    const rows = await sql`SELECT * FROM shared_notes WHERE note_id = ${noteId}`;
    return rows.map(mapRowToHtmlSharedNote);
  }

  async getSharedNotesByEmail(email: string): Promise<{ note: Note; sharedBy: string; permission: 'view' | 'edit' }[]> {
    const formattedEmail = email.trim().toLowerCase();

    if (!isPostgresEnabled()) {
      const data = readFallbackDb();
      const shares = data.sharedNotes.filter((sn) => sn.sharedWithEmail === formattedEmail);

      const results: { note: Note; sharedBy: string; permission: 'view' | 'edit' }[] = [];
      for (const share of shares) {
        const note = data.notes.find((n) => n.id === share.noteId);
        if (note) {
          const owner = data.users.find((u) => u.id === note.userId);
          results.push({
            note,
            sharedBy: owner ? owner.name || owner.email : 'Unknown User',
            permission: share.permission,
          });
        }
      }
      return results;
    }

    await ensureSchema();
    const sql = getSql();
    const shares = await sql`SELECT * FROM shared_notes WHERE shared_with_email = ${formattedEmail}`;

    const results: { note: Note; sharedBy: string; permission: 'view' | 'edit' }[] = [];
    for (const share of shares) {
      const note = await this.getNoteById(share.note_id);
      if (note) {
        const owner = await this.getUserById(note.userId);
        results.push({
          note,
          sharedBy: owner ? owner.name || owner.email : 'Unknown User',
          permission: share.permission,
        });
      }
    }
    return results;
  }

  async hasViewPermission(noteId: string, userId: string): Promise<boolean> {
    if (!isPostgresEnabled()) {
      const data = readFallbackDb();
      const note = data.notes.find((n) => n.id === noteId);
      if (!note) return false;
      if (note.userId === userId) return true;

      const user = data.users.find((u) => u.id === userId);
      if (!user) return false;

      return data.sharedNotes.some(
        (sn) => sn.noteId === noteId && sn.sharedWithEmail === user.email.toLowerCase()
      );
    }

    await ensureSchema();
    const sql = getSql();
    const note = await this.getNoteById(noteId);
    if (!note) return false;
    if (note.userId === userId) return true;

    const user = await this.getUserById(userId);
    if (!user) return false;

    const shares = await sql`
      SELECT id 
      FROM shared_notes 
      WHERE note_id = ${noteId} AND shared_with_email = ${user.email.toLowerCase()}
    `;
    return shares && shares.length > 0;
  }

  async hasEditPermission(noteId: string, userId: string): Promise<boolean> {
    if (!isPostgresEnabled()) {
      const data = readFallbackDb();
      const note = data.notes.find((n) => n.id === noteId);
      if (!note) return false;
      if (note.userId === userId) return true;

      const user = data.users.find((u) => u.id === userId);
      if (!user) return false;

      return data.sharedNotes.some(
        (sn) => sn.noteId === noteId && sn.sharedWithEmail === user.email.toLowerCase() && sn.permission === 'edit'
      );
    }

    await ensureSchema();
    const sql = getSql();
    const note = await this.getNoteById(noteId);
    if (!note) return false;
    if (note.userId === userId) return true;

    const user = await this.getUserById(userId);
    if (!user) return false;

    const shares = await sql`
      SELECT id 
      FROM shared_notes 
      WHERE note_id = ${noteId} AND shared_with_email = ${user.email.toLowerCase()} AND permission = 'edit'
    `;
    return shares && shares.length > 0;
  }
}

export const db = new DatabaseStore();

