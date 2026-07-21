const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
const crypto = require('crypto');
const { OpenAI } = require('openai');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 8000;

// Enable CORS and JSON parsing
app.use(cors());
app.use(express.json());

// Directories setup
const DATA_DIR = path.join(__dirname, 'data');
const USERS_DIR = path.join(DATA_DIR, 'users');
const AUDIO_DIR = path.join(DATA_DIR, 'audio');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);
if (!fs.existsSync(USERS_DIR)) fs.mkdirSync(USERS_DIR);
if (!fs.existsSync(AUDIO_DIR)) fs.mkdirSync(AUDIO_DIR);

// Load OpenAI API Key
let openAiKey = process.env.OPENAI_API_KEY || 'sk-64108302a4b444ba99bdf1122075949b';
try {
  const keysPath = path.join(DATA_DIR, 'clés.txt');
  if (fs.existsSync(keysPath)) {
    const fileContent = fs.readFileSync(keysPath, 'utf8').trim();
    if (fileContent && fileContent.startsWith('sk-')) {
      openAiKey = fileContent;
    }
  }
} catch (err) {
  console.warn("⚠️ Could not read OpenAI key from data/clés.txt:", err.message);
}

const openai = new OpenAI({ apiKey: openAiKey });

// Configure Multer for Audio Uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, AUDIO_DIR);
  },
  filename: (req, file, cb) => {
    const username = req.body.user || 'Anonymous';
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    cb(null, `${username}_${timestamp}.webm`);
  }
});
const upload = multer({ storage });

// Database Connection
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'Nuel1905DB',
  database: process.env.DB_NAME || 'speakease_db',
  socketPath: process.env.DB_SOCKET || '/opt/lampp/var/mysql/mysql.sock'
};

let pool = null;
let useDb = false;

async function initDb() {
  try {
    // Attempt standard connection or socket
    if (fs.existsSync(dbConfig.socketPath)) {
      pool = mysql.createPool({
        socketPath: dbConfig.socketPath,
        user: dbConfig.user,
        password: dbConfig.password,
        database: dbConfig.database,
        waitForConnections: true,
        connectionLimit: 5
      });
    } else {
      pool = mysql.createPool({
        host: dbConfig.host,
        user: dbConfig.user,
        password: dbConfig.password,
        database: dbConfig.database,
        waitForConnections: true,
        connectionLimit: 5
      });
    }
    // Test connection
    const conn = await pool.getConnection();
    console.log("🟢 Successfully connected to MySQL database.");
    conn.release();
    useDb = true;

    // Create tables if they don't exist
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        pesdeau VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        gender VARCHAR(50) NOT NULL
      )
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_progress (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        fluency DOUBLE DEFAULT 0,
        confidence DOUBLE DEFAULT 0,
        pronunciation DOUBLE DEFAULT 0,
        total_interactions INT DEFAULT 0,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS conversations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        role VARCHAR(50) NOT NULL,
        content TEXT NOT NULL,
        feedback TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS sessions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        theme VARCHAR(255) NOT NULL,
        mode VARCHAR(50) NOT NULL,
        score DOUBLE NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
  } catch (err) {
    console.warn("⚠️ MySQL Database not reachable. Falling back to local JSON file storage engine.", err.message);
    useDb = false;
  }
}
initDb();

// Helper: Hashed Filename for JSON fallback
function getUserFilePath(username) {
  const md5Hash = crypto.createHash('md5').update(username).digest('hex');
  return path.join(USERS_DIR, `${md5Hash}.json`);
}

// Helper: Read user profile data from JSON
function readUserJson(username) {
  const filePath = getUserFilePath(username);
  if (fs.existsSync(filePath)) {
    try {
      return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch (e) {
      console.error("Error reading user JSON:", e);
    }
  }
  return {
    history: [],
    progress: { fluency: 10, confidence: 10, pronunciation: 10, totalInteractions: 0 },
    sessions: []
  };
}

// Helper: Write user profile data to JSON
function writeUserJson(username, data) {
  const filePath = getUserFilePath(username);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

// Helper: Credentials JSON
const CREDENTIALS_FILE = path.join(USERS_DIR, 'credentials.json');
function readCredentials() {
  if (fs.existsSync(CREDENTIALS_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(CREDENTIALS_FILE, 'utf8'));
    } catch (e) {
      return {};
    }
  }
  return {};
}
function writeCredentials(creds) {
  fs.writeFileSync(CREDENTIALS_FILE, JSON.stringify(creds, null, 4), 'utf8');
}

/* ==========================================
   ROUTE: /api/auth.php (Login & Register)
   ========================================== */
app.post(['/api/auth.php', '/api/auth'], async (req, res) => {
  const { pesdeau, password, gender, action } = req.body;
  if (!pesdeau || !password) {
    return res.status(400).json({ success: false, error: 'Pesdeau and password are required' });
  }

  const username = pesdeau.trim();

  if (useDb) {
    try {
      if (action === 'register') {
        const [rows] = await pool.query('SELECT id FROM users WHERE pesdeau = ?', [username]);
        if (rows.length > 0) {
          return res.json({ success: false, error: 'Pesdeau already exists' });
        }
        if (!gender) {
          return res.json({ success: false, error: 'Gender is required' });
        }
        const hash = bcrypt.hashSync(password, 10);
        const [result] = await pool.query('INSERT INTO users (pesdeau, password_hash, gender) VALUES (?, ?, ?)', [username, hash, gender]);
        const userId = result.insertId;
        await pool.query('INSERT INTO user_progress (user_id, fluency, confidence, pronunciation, total_interactions) VALUES (?, 10, 10, 10, 0)', [userId]);
        
        return res.json({ success: true, token: crypto.randomBytes(16).toString('hex'), gender });
      } else {
        // Login
        const [rows] = await pool.query('SELECT id, password_hash, gender FROM users WHERE pesdeau = ?', [username]);
        if (rows.length === 0) {
          return res.json({ success: false, error: 'Pesdeau not found' });
        }
        const user = rows[0];
        if (!bcrypt.compareSync(password, user.password_hash)) {
          return res.json({ success: false, error: 'Invalid password' });
        }
        return res.json({ success: true, token: crypto.randomBytes(16).toString('hex'), gender: user.gender });
      }
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, error: 'Database error: ' + err.message });
    }
  } else {
    // Fallback: JSON File Authentication
    const creds = readCredentials();
    if (action === 'register') {
      if (creds[username]) {
        return res.json({ success: false, error: 'Pesdeau already exists' });
      }
      if (!gender) {
        return res.json({ success: false, error: 'Gender is required' });
      }
      const hash = bcrypt.hashSync(password, 10);
      creds[username] = { password: hash, gender };
      writeCredentials(creds);

      // Initialize user file
      const userProfile = {
        history: [],
        progress: { fluency: 10, confidence: 10, pronunciation: 10, totalInteractions: 0 },
        sessions: []
      };
      writeUserJson(username, userProfile);

      return res.json({ success: true, token: crypto.randomBytes(16).toString('hex'), gender });
    } else {
      // Login
      const user = creds[username];
      if (!user) {
        return res.json({ success: false, error: 'Pesdeau not found' });
      }
      if (!bcrypt.compareSync(password, user.password)) {
        return res.json({ success: false, error: 'Invalid password' });
      }
      return res.json({ success: true, token: crypto.randomBytes(16).toString('hex'), gender: user.gender });
    }
  }
});

/* ==========================================
   ROUTE: /api/get_history.php (Retrieve History)
   ========================================== */
app.get(['/api/get_history.php', '/api/get_history'], async (req, res) => {
  const username = req.query.user;
  if (!username) {
    return res.status(400).json({ error: 'User is required' });
  }

  if (useDb) {
    try {
      const [userRows] = await pool.query('SELECT id FROM users WHERE pesdeau = ?', [username]);
      if (userRows.length === 0) {
        return res.json({ history: [], progress: { fluency: 10, confidence: 10, pronunciation: 10, totalInteractions: 0 } });
      }
      const userId = userRows[0].id;
      const [historyRows] = await pool.query('SELECT role, content, feedback, timestamp FROM conversations WHERE user_id = ? ORDER BY timestamp ASC LIMIT 50', [userId]);
      const [progressRows] = await pool.query('SELECT fluency, confidence, pronunciation, total_interactions AS totalInteractions FROM user_progress WHERE user_id = ?', [userId]);
      const progress = progressRows[0] || { fluency: 10, confidence: 10, pronunciation: 10, totalInteractions: 0 };

      return res.json({ history: historyRows, progress });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Database error: ' + err.message });
    }
  } else {
    // Fallback: JSON file
    const data = readUserJson(username);
    return res.json({
      history: data.history,
      progress: data.progress
    });
  }
});

/* ==========================================
   ROUTE: /api/chat.php (Advanced Coach Engine)
   ========================================== */
app.post(['/api/chat.php', '/api/chat'], async (req, res) => {
  const { message, theme, mode, user, history, level } = req.body;
  const username = user || 'Anonymous';
  const selectedTheme = theme || 'General Conversation';
  const inputLevel = level || 'Intermediate';

  if (!message || message.trim() === '') {
    // Welcome message if empty
    const greetings = [
      `Hi ${username}! I'm **SpeakEase AI**, your advanced English speaking coach. 🌍\n\nWe can practice any topic today (e.g. Job Interviews, Travel, Business, Cassava Agriculture, AI). Ready to start? Just tell me what you'd like to talk about!`,
      `Hello ${username}! I'm ready to help you practice English. You are practicing at the **${inputLevel}** level. Let me know what topic you'd like to dive into!`
    ];
    return res.json({
      reply: greetings[Math.floor(Math.random() * greetings.length)],
      feedback: "Let's begin!",
      fluency_score: 10,
      confidence_score: 10,
      pronunciation_score: 10,
      timestamp: new Date().toISOString()
    });
  }

  // Build high-intelligence prompt for GPT-4o
  const systemPrompt = `You are SpeakEase AI, the ultimate English Conversation Coach for the year 2026.
Core Rules:
1. Speak in clear, natural, human-like English.
2. Adapt your speech complexity, sentence length, and vocabulary difficulty to the user's level: **${inputLevel}**.
   - Beginner: Simple sentences, common words, clear syntax.
   - Intermediate: Medium complexity, introduces common idioms, moderate rate.
   - Advanced: Academic, professional, or complex topics with advanced idioms, slang, and phrasal verbs.
3. Be supportive and conversational. If the mode is "pressure", act like an energetic interviewer, firing rapid questions to test user response times.
4. Correct grammar, pronunciation indicators, spelling, and phrasing in the JSON response format.

You MUST respond ONLY in a valid JSON object matching this structure:
{
  "reply": "Your conversational response in English. Keep it concise (2-4 sentences) and engaging.",
  "feedback": "A short, positive coaching comment correcting any grammar/vocabulary mistakes. If there are none, praise them briefly.",
  "fluency_score": <number between 10 and 100 assessing their sentence structure, flow, and expression>,
  "confidence_score": <number between 10 and 100 assessing sentence completion, punctuation usage, and length>,
  "pronunciation_score": <number between 10 and 100 estimating their articulation and text construction quality>,
  "grammar_corrections": "Clear analysis of any mistakes made in the input message (e.g. spelling, tense, punctuation) or null if perfect.",
  "suggestions": ["1 or 2 specific vocabulary words or phrasal verbs related to the topic that they could use next time.", "An alternative, more natural way to phrase their sentence."]
}

Current Theme: ${selectedTheme}
User Level: ${inputLevel}
User Name: ${username}`;

  const messages = [
    { role: 'system', content: systemPrompt }
  ];

  // Feed history (last 8 messages for memory)
  const conversationHistory = history || [];
  conversationHistory.slice(-8).forEach(msg => {
    messages.push({
      role: msg.role === 'user' ? 'user' : 'assistant',
      content: msg.content
    });
  });

  messages.push({ role: 'user', content: message });

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: messages,
      response_format: { type: "json_object" },
      temperature: 0.8,
      max_tokens: 450
    });

    const aiResponse = JSON.parse(completion.choices[0].message.content);
    
    // Save to Database or JSON file
    if (useDb) {
      try {
        const [userRows] = await pool.query('SELECT id FROM users WHERE pesdeau = ?', [username]);
        if (userRows.length > 0) {
          const userId = userRows[0].id;
          // Insert conversation history
          await pool.query('INSERT INTO conversations (user_id, role, content, feedback, timestamp) VALUES (?, "user", ?, "", NOW())', [userId, message]);
          await pool.query('INSERT INTO conversations (user_id, role, content, feedback, timestamp) VALUES (?, "ai", ?, ?, NOW())', [userId, aiResponse.reply, aiResponse.feedback]);
          
          // Update overall progress
          await pool.query(`
            UPDATE user_progress 
            SET fluency = LEAST(100, (fluency * 0.9) + ? * 0.1), 
                confidence = LEAST(100, (confidence * 0.9) + ? * 0.1),
                pronunciation = LEAST(100, (pronunciation * 0.9) + ? * 0.1),
                total_interactions = total_interactions + 1 
            WHERE user_id = ?`,
            [aiResponse.fluency_score, aiResponse.confidence_score, aiResponse.pronunciation_score, userId]
          );

          // Save session
          const avgScore = (aiResponse.fluency_score + aiResponse.confidence_score + aiResponse.pronunciation_score) / 3;
          await pool.query('INSERT INTO sessions (user_id, theme, mode, score) VALUES (?, ?, ?, ?)', [userId, selectedTheme, mode || 'normal', avgScore]);
        }
      } catch (dbErr) {
        console.error("Failed to save to database:", dbErr);
      }
    } else {
      // Fallback: JSON File Storage
      const userProfile = readUserJson(username);
      userProfile.history.push({ role: 'user', content: message, timestamp: new Date().toISOString() });
      userProfile.history.push({ role: 'ai', content: aiResponse.reply, feedback: aiResponse.feedback, timestamp: new Date().toISOString() });

      // Exponential moving average for progress
      const prev = userProfile.progress;
      userProfile.progress = {
        fluency: Math.min(100, Math.round((prev.fluency || 10) * 0.8 + aiResponse.fluency_score * 0.2)),
        confidence: Math.min(100, Math.round((prev.confidence || 10) * 0.8 + aiResponse.confidence_score * 0.2)),
        pronunciation: Math.min(100, Math.round((prev.pronunciation || 10) * 0.8 + aiResponse.pronunciation_score * 0.2)),
        totalInteractions: (prev.totalInteractions || 0) + 1
      };

      const avgScore = (aiResponse.fluency_score + aiResponse.confidence_score + aiResponse.pronunciation_score) / 3;
      userProfile.sessions.push({
        theme: selectedTheme,
        mode: mode || 'normal',
        timestamp: new Date().toISOString(),
        score: Math.round(avgScore)
      });

      writeUserJson(username, userProfile);
    }

    return res.json({
      reply: aiResponse.reply,
      feedback: aiResponse.feedback,
      fluency_score: aiResponse.fluency_score,
      confidence_score: aiResponse.confidence_score,
      pronunciation_score: aiResponse.pronunciation_score,
      grammar_corrections: aiResponse.grammar_corrections,
      suggestions: aiResponse.suggestions,
      timestamp: new Date().toISOString()
    });

  } catch (err) {
    console.error("OpenAI Chat Completion Error:", err);
    // Smart offline conversational fallback if API fails
    return res.json({
      reply: `I understand you want to talk about "${selectedTheme}". That's a great choice! Could you expand on that? (Note: The connection to OpenAI is currently loading)`,
      feedback: "Keep talking! You're doing fine.",
      fluency_score: 55,
      confidence_score: 55,
      pronunciation_score: 55,
      suggestions: ["Try phrasing it clearly", "Focus on slow pronunciation"],
      timestamp: new Date().toISOString()
    });
  }
});

/* ==========================================
   ROUTE: /api/dictionary (Word Definitions)
   ========================================== */
app.post('/api/dictionary', async (req, res) => {
  const { word, context } = req.body;
  if (!word) {
    return res.status(400).json({ error: 'Word is required' });
  }

  const prompt = `Provide definition, phonetic/pronunciation guide, synonyms, antonyms, and a usage example for the English word: "${word}".
If the word is part of a phrasal verb, slang, or idiom in context ("${context || ''}"), explain that meaning as well.

Respond ONLY in a JSON object structure:
{
  "word": "${word}",
  "pronunciation": "Phonetic spelling or IPA guide",
  "definition": "Clear concise English definition",
  "category": "noun / verb / adjective / idiom / slang / phrasal verb",
  "synonyms": ["synonym1", "synonym2", "synonym3"],
  "antonyms": ["antonym1", "antonym2"],
  "example": "An illustrative sentence using the word in context."
}`;

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: "json_object" },
      temperature: 0.5,
      max_tokens: 300
    });
    
    return res.json(JSON.parse(completion.choices[0].message.content));
  } catch (err) {
    console.error("Dictionary lookup error:", err);
    // Offline dictionary fallbacks
    return res.json({
      word: word,
      pronunciation: "/unknown/",
      definition: "Definition unavailable offline.",
      category: "vocabulary",
      synonyms: [],
      antonyms: [],
      example: `Let's use "${word}" in daily conversation.`
    });
  }
});

/* ==========================================
   ROUTE: /api/progress.php (Retrieve Progress Metrics)
   ========================================== */
app.get(['/api/progress.php', '/api/progress'], async (req, res) => {
  const username = req.query.user || 'Anonymous';

  if (useDb) {
    try {
      const [userRows] = await pool.query('SELECT id FROM users WHERE pesdeau = ?', [username]);
      if (userRows.length === 0) {
        return res.json({ success: true, progress: { fluency: 10, confidence: 10, pronunciation: 10, totalInteractions: 0 }, level: 'Beginner', sessions: [] });
      }
      const userId = userRows[0].id;
      const [progressRows] = await pool.query('SELECT fluency, confidence, pronunciation, total_interactions AS totalInteractions FROM user_progress WHERE user_id = ?', [userId]);
      const progress = progressRows[0] || { fluency: 10, confidence: 10, pronunciation: 10, totalInteractions: 0 };
      const [sessionRows] = await pool.query('SELECT theme, mode, score, timestamp FROM sessions WHERE user_id = ? ORDER BY timestamp DESC LIMIT 10', [userId]);
      
      const overall = (progress.fluency + progress.confidence + progress.pronunciation) / 3;
      let level = 'Beginner';
      if (overall >= 80) level = 'Advanced';
      else if (overall >= 60) level = 'Upper Intermediate';
      else if (overall >= 40) level = 'Intermediate';
      else if (overall >= 20) level = 'Elementary';

      return res.json({
        success: true,
        progress,
        level,
        sessions: sessionRows
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Database error: ' + err.message });
    }
  } else {
    // JSON file fallback
    const userProfile = readUserJson(username);
    const overall = ((userProfile.progress?.fluency || 10) + (userProfile.progress?.confidence || 10) + (userProfile.progress?.pronunciation || 10)) / 3;
    let level = 'Beginner';
    if (overall >= 80) level = 'Advanced';
    else if (overall >= 60) level = 'Upper Intermediate';
    else if (overall >= 40) level = 'Intermediate';
    else if (overall >= 20) level = 'Elementary';

    return res.json({
      success: true,
      progress: userProfile.progress,
      level,
      sessions: userProfile.sessions.slice(-10)
    });
  }
});

/* ==========================================
   ROUTE: /api/speech-to-text.php (Whisper STT)
   ========================================== */
app.post(['/api/speech-to-text.php', '/api/speech-to-text'], upload.single('audio'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No audio file received' });
  }

  try {
    const audioPath = req.file.path;
    const transcription = await openai.audio.transcriptions.create({
      file: fs.createReadStream(audioPath),
      model: 'whisper-1',
      language: 'en'
    });

    return res.json({
      success: true,
      text: transcription.text,
      filename: req.file.filename
    });
  } catch (err) {
    console.error("Speech transcription error:", err);
    return res.status(500).json({ error: 'Whisper STT error: ' + err.message });
  }
});

/* ==========================================
   ROUTE: /api/save_audio.php (Upload Recording)
   ========================================== */
app.post(['/api/save_audio.php', '/api/save_audio'], upload.single('audio'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No audio file received' });
  }
  return res.json({ success: true, filename: req.file.filename });
});

/* ==========================================
   ROUTE: /api/tts (Text-to-Speech Streaming)
   ========================================== */
app.post('/api/tts', async (req, res) => {
  const { text } = req.body;
  if (!text) {
    return res.status(400).json({ error: 'Text is required' });
  }

  const cleanText = text.replace(/[*#_`~]/g, ''); // strip markdown styling for TTS

  // Check ElevenLabs key in environment
  const elevenLabsKey = process.env.ELEVENLABS_API_KEY;
  const voiceId = process.env.ELEVENLABS_VOICE_ID || 'pNInz6obpgnA5IbGhJ6C'; // Adam Voice (Deep Male)

  if (elevenLabsKey) {
    try {
      const axios = require('axios');
      const response = await axios({
        method: 'POST',
        url: `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/stream`,
        data: {
          text: cleanText,
          model_id: "eleven_monolingual_v1",
          voice_settings: { stability: 0.75, similarity_boost: 0.75 }
        },
        headers: {
          'xi-api-key': elevenLabsKey,
          'accept': 'audio/mpeg',
          'content-type': 'application/json'
        },
        responseType: 'stream'
      });

      res.setHeader('Content-Type', 'audio/mpeg');
      response.data.pipe(res);
      return;
    } catch (err) {
      console.warn("ElevenLabs TTS failed, attempting OpenAI fallback...", err.message);
    }
  }

  // Fallback to OpenAI TTS API
  if (openAiKey) {
    try {
      const mp3 = await openai.audio.speech.create({
        model: "tts-1",
        voice: "onyx", // Male voice (onyx/echo/alloy)
        input: cleanText
      });
      const buffer = Buffer.from(await mp3.arrayBuffer());
      res.setHeader('Content-Type', 'audio/mpeg');
      res.send(buffer);
      return;
    } catch (err) {
      console.error("OpenAI TTS failed:", err);
    }
  }

  // Final failure
  res.status(500).json({ error: 'All TTS engines failed.' });
});

app.listen(PORT, () => {
  console.log(`🚀 SpeakEase AI Node.js Backend listening on port ${PORT}`);
});
