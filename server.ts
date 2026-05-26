import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { db } from './src/server/db.js';
import { GoogleGenAI } from '@google/genai';


let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error('GEMINI_API_KEY environment variable is not set. Please add it via the Secrets panel in Google AI Studio.');
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  
  app.use(express.json());

  
  app.use((err: any, req: any, res: any, next: any) => {
    if (err instanceof SyntaxError && 'status' in err && err.status === 400) {
      return res.status(400).json({ error: 'Malformed JSON payload' });
    }
    next();
  });

  
  const createToken = (userId: string, email: string) => {
    const payload = { userId, email, timestamp: Date.now() };
    return Buffer.from(JSON.stringify(payload)).toString('base64');
  };

  
  const authenticateToken = async (req: any, res: any, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }

    try {
      const payload = JSON.parse(Buffer.from(token, 'base64').toString('utf-8'));
      
      if (!payload.userId || !payload.email) {
        return res.status(403).json({ error: 'Invalid session token format.' });
      }

      const user = await db.getUserById(payload.userId);
      if (!user) {
        return res.status(403).json({ error: 'User does not exist.' });
      }

      req.user = user;
      next();
    } catch (e) {
      return res.status(403).json({ error: 'Session expired or invalid format. Please log in again.' });
    }
  };

  

  
  app.post('/api/auth/register', async (req, res) => {
    const { email, password, name } = req.body;
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required' });
    }

    try {
      const user = await db.createUser(email, password, name);
      const token = createToken(user.id, user.email);
      res.status(201).json({
        token,
        user: { id: user.id, email: user.email, name: user.name },
      });
    } catch (e: any) {
      res.status(400).json({ error: e.message || 'Registration failed' });
    }
  });

  
  app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    try {
      const user = await db.getUserByEmail(email);
      if (!user) {
        return res.status(400).json({ error: 'Invalid email or password' });
      }

      const verified = db.hashPassword(password) === user.passwordHash;
      if (!verified) {
        return res.status(400).json({ error: 'Invalid email or password' });
      }

      const token = createToken(user.id, user.email);
      res.json({
        token,
        user: { id: user.id, email: user.email, name: user.name },
      });
    } catch (e: any) {
      res.status(500).json({ error: 'Login failed due to server error' });
    }
  });

  
  app.get('/api/auth/me', authenticateToken, (req: any, res) => {
    res.json({
      user: { id: req.user.id, email: req.user.email, name: req.user.name },
    });
  });

  
  app.get('/api/notes', authenticateToken, async (req: any, res) => {
    try {
      const notes = await db.getNotesByUserId(req.user.id);
      
      const sorted = notes.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
      res.json(sorted);
    } catch (e: any) {
      res.status(500).json({ error: 'Failed to retrieve notes' });
    }
  });

  
  app.post('/api/notes', authenticateToken, async (req: any, res) => {
    try {
      const { title, content, tags } = req.body;
      const note = await db.createNote(req.user.id, title, content, tags);
      res.status(201).json(note);
    } catch (e: any) {
      res.status(500).json({ error: 'Failed to create note' });
    }
  });

  
  app.put('/api/notes/:id', authenticateToken, async (req: any, res) => {
    try {
      const noteId = req.params.id;
      const { title, content, tags } = req.body;
      const updated = await db.updateNote(noteId, req.user.id, { title, content, tags });
      res.json(updated);
    } catch (e: any) {
      res.status(400).json({ error: e.message || 'Failed to update note' });
    }
  });

  
  app.delete('/api/notes/:id', authenticateToken, async (req: any, res) => {
    try {
      const noteId = req.params.id;
      await db.deleteNote(noteId, req.user.id);
      res.json({ success: true, message: 'Note deleted successfully' });
    } catch (e: any) {
      res.status(400).json({ error: e.message || 'Failed to delete note' });
    }
  });

  
  app.post('/api/notes/:id/share', authenticateToken, async (req: any, res) => {
    try {
      const noteId = req.params.id;
      const { email, permission } = req.body;

      if (!email || !permission) {
        return res.status(400).json({ error: 'Email and permission level (view/edit) are required' });
      }

      const share = await db.shareNote(noteId, req.user.id, email, permission);
      res.json({ success: true, share });
    } catch (e: any) {
      res.status(400).json({ error: e.message || 'Failed to share note' });
    }
  });

  
  app.get('/api/notes/:id/shares', authenticateToken, async (req: any, res) => {
    try {
      const noteId = req.params.id;
      const note = await db.getNoteById(noteId);
      if (!note) {
        return res.status(404).json({ error: 'Note not found' });
      }
      if (note.userId !== req.user.id) {
        return res.status(403).json({ error: 'Only the note owner can view shares' });
      }
      const shares = await db.getSharesForNote(noteId);
      res.json(shares);
    } catch (e: any) {
      res.status(400).json({ error: e.message || 'Failed to get shares' });
    }
  });

  
  app.get('/api/notes/shared', authenticateToken, async (req: any, res) => {
    try {
      const shared = await db.getSharedNotesByEmail(req.user.email);
      res.json(shared);
    } catch (e: any) {
      res.status(500).json({ error: 'Failed to retrieve shared notes' });
    }
  });

  
  app.post('/api/ai/action', authenticateToken, async (req: any, res) => {
    const { action, content, noteId } = req.body;
    if (!action || !content) {
      return res.status(400).json({ error: 'Action and content are required' });
    }

    
    if (noteId && !await db.hasViewPermission(noteId, req.user.id)) {
      return res.status(403).json({ error: 'Insufficient permissions to analyze this note' });
    }

    try {
      const ai = getGeminiClient();
      let prompt = '';

      switch (action) {
        case 'summarize':
          prompt = `You are a productivity companion helping summarized notes in NoteFlow.
Generate a high-quality summary of the note contents below. Break it down into clean bullet points with a brief introductory sentence of key takeaway. Keep it concise, professional, and elegant. Here is the note content:\n\n${content}`;
          break;
        case 'improve':
          prompt = `You are an elite proofreader and structure improver in NoteFlow (a Notion-like editor).
Improve the readability, vocabulary, grammar, and flow of the note contents below.
Make it sound clear, elegant, and professional while retaining original information and headings.
Provide ONLY the improved text directly without any introductory greetings, meta-comments or markdown code blocks wrappers.
Here is the note content:\n\n${content}`;
          break;
        case 'extract':
          prompt = `You are an intelligent task extractor in NoteFlow.
Analyze the note contents below and extract all actionable next steps, key todo items, decisions, and dates or tags mentioned.
Format them as a clean list of checked todo items and action points. If none are found, suggest potential logical next steps based on the context. Here is the note content:\n\n${content}`;
          break;
        case 'tags':
          prompt = `You are an auto-tagging engine in NoteFlow.
Analyze the note content below and generate 2 to 5 highly relevant tag names (single words, lowercase, e.g. 'work', 'recipe', 'meeting', 'ideas').
Provide ONLY the tag names as a simple list separated by commas, e.g. "productivity, research, ideas". Do not write any other conversational filler or markup.
Here is the note content:\n\n${content}`;
          break;
        default:
          return res.status(400).json({ error: 'Invalid AI action requested' });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
      });

      const text = response.text || 'No response generated from the AI model.';
      res.json({ result: text, action });
    } catch (e: any) {
      console.error('Error running AI assistant feature:', e);
      res.status(500).json({ error: e.message || 'Error occurred while contacting Gemini AI engine.' });
    }
  });

  
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NoteFlow Server running on http://0.0.0.0:${PORT} in ${process.env.NODE_ENV || 'development'} mode.`);
  });
}

startServer().catch((err) => {
  console.error('Fatal: Failed to start NoteFlow server:', err);
});
