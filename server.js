const express = require('express');
const cors = require('cors');
const path = require('path');
const Database = require('better-sqlite3');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Base de donnees SQLite locale sauvegardee sur disque
const db = new Database(path.join(__dirname, 'pipisto_world.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    phone_or_email TEXT UNIQUE NOT NULL,
    birth_date TEXT DEFAULT '',
    language TEXT DEFAULT 'fr',
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    conversation_id TEXT NOT NULL DEFAULT 'general',
    sender_id TEXT NOT NULL,
    sender_name TEXT NOT NULL,
    body TEXT NOT NULL,
    msg_type TEXT DEFAULT 'text',
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS posts (
    id TEXT PRIMARY KEY,
    author_id TEXT NOT NULL,
    author_name TEXT NOT NULL,
    category TEXT DEFAULT 'Actualite Nationale',
    content TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_messages_created ON messages(created_at);
  CREATE INDEX IF NOT EXISTS idx_posts_created ON posts(created_at);
`);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'PIPISTO WORLD Server' });
});

// Inscription / Connexion
app.post('/api/users', (req, res) => {
  try {
    const { id, full_name, phone_or_email, birth_date, language } = req.body;
    if (!full_name || !phone_or_email) {
      return res.status(400).json({ error: 'Nom et contact requis.' });
    }
    const cleanContact = String(phone_or_email).trim().toLowerCase();
    const cleanName = String(full_name).trim().slice(0, 80);
    const cleanBirth = String(birth_date || '').slice(0, 30);
    const cleanLang = String(language || 'fr').slice(0, 15);
    const now = Date.now();

    const existing = db.prepare('SELECT * FROM users WHERE phone_or_email = ?').get(cleanContact);
    if (existing) {
      db.prepare('UPDATE users SET full_name = ?, birth_date = ?, language = ? WHERE id = ?')
        .run(cleanName, cleanBirth, cleanLang, existing.id);
      return res.json({ user: db.prepare('SELECT * FROM users WHERE id = ?').get(existing.id) });
    }

    const userId = id || 'usr_' + now + '_' + Math.random().toString(36).slice(2, 7);
    db.prepare(`
      INSERT INTO users (id, full_name, phone_or_email, birth_date, language, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(userId, cleanName, cleanContact, cleanBirth, cleanLang, now);

    return res.status(201).json({ user: db.prepare('SELECT * FROM users WHERE id = ?').get(userId) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Erreur serveur inscription.' });
  }
});

// Liste des utilisateurs inscrits
app.get('/api/users', (req, res) => {
  const users = db.prepare('SELECT id, full_name, language, created_at FROM users ORDER BY created_at DESC LIMIT 100').all();
  res.json({ users });
});

// Envoi message (anti-doublon via PRIMARY KEY)
app.post('/api/messages', (req, res) => {
  try {
    const { id, conversation_id, sender_id, sender_name, body, msg_type, created_at } = req.body;
    if (!sender_id || !sender_name || !body || !String(body).trim()) {
      return res.status(400).json({ error: 'Expediteur et message requis.' });
    }
    const msgId = id || 'msg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
    const convId = String(conversation_id || 'general').slice(0, 60);
    const cleanSenderId = String(sender_id).slice(0, 80);
    const cleanSenderName = String(sender_name).trim().slice(0, 80);
    const cleanBody = String(body).trim().slice(0, 2000);
    const cleanType = String(msg_type || 'text').slice(0, 20);
    const ts = Number(created_at) || Date.now();

    db.prepare(`
      INSERT OR IGNORE INTO messages (id, conversation_id, sender_id, sender_name, body, msg_type, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(msgId, convId, cleanSenderId, cleanSenderName, cleanBody, cleanType, ts);

    return res.status(201).json({ message: db.prepare('SELECT * FROM messages WHERE id = ?').get(msgId) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Erreur envoi message.' });
  }
});

// Recuperation des nouveaux messages (economie de Mo)
app.get('/api/messages', (req, res) => {
  try {
    const since = Number(req.query.since) || 0;
    const conversationId = String(req.query.conversation_id || 'general');
    const rows = db.prepare(`
      SELECT * FROM messages
      WHERE conversation_id = ? AND created_at > ?
      ORDER BY created_at ASC
      LIMIT 200
    `).all(conversationId, since);
    return res.json({ messages: rows });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Erreur lecture messages.' });
  }
});

// Publications Fil d'actualite / Pays
app.post('/api/posts', (req, res) => {
  try {
    const { id, author_id, author_name, category, content, created_at } = req.body;
    if (!author_id || !author_name || !content || !String(content).trim()) {
      return res.status(400).json({ error: 'Auteur et contenu requis.' });
    }
    const postId = id || 'post_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
    const ts = Number(created_at) || Date.now();
    db.prepare(`
      INSERT OR IGNORE INTO posts (id, author_id, author_name, category, content, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      postId,
      String(author_id).slice(0, 80),
      String(author_name).trim().slice(0, 80),
      String(category || 'Actualite Nationale').slice(0, 50),
      String(content).trim().slice(0, 3000),
      ts
    );
    return res.status(201).json({ post: db.prepare('SELECT * FROM posts WHERE id = ?').get(postId) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Erreur publication.' });
  }
});

app.get('/api/posts', (req, res) => {
  const since = Number(req.query.since) || 0;
  const rows = db.prepare(`
    SELECT * FROM posts WHERE created_at > ? ORDER BY created_at DESC LIMIT 100
  `).all(since);
  res.json({ posts: rows });
});

app.listen(PORT, () => {
  console.log(`PIPISTO WORLD demarre sur http://localhost:${PORT}`);
});
