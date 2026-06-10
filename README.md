# MeetingMind

> AI-powered meeting intelligence that automatically transcribes recordings, extracts action items, assigns tasks based on team roles, and syncs everything to your Notion kanban — instantly.

---

## What it does

You upload a meeting recording (or invite a bot directly into your live meeting) and MeetingMind:

1. **Transcribes** the audio with speaker identification
2. **Extracts** all action items and tasks discussed
3. **Assigns** tasks to the right person based on their name and role
4. **Detects** task status from context (Not started / In progress / Done)
5. **Pushes** everything to your Notion kanban board automatically

No manual note-taking. No follow-up emails. Just action.

---

## 🖼️ How it looks

```
Meeting recording / Live bot
         ↓
ElevenLabs → transcript with speaker labels
         ↓
Groq (Llama 3) → tasks with assignees + status
         ↓
Notion API → kanban cards created automatically
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React + TypeScript (Lovable) |
| Backend | Python + FastAPI |
| Speech to Text | ElevenLabs |
| AI / LLM | Groq (Llama 3.1) |
| Task Management | Notion API |
| Meeting Bot | MeetingBaaS |

Alternatives of current Tech Stack: 
- AssemblyAI instead of ElevenLabs
- Gemini instead of Groq (Llama). Used Groq cause of rate limit by Gemini Flash.
- Entire frontend was generated using lovable. Feel free to customize or rebuild from scratch. 
---

## 📋 Prerequisites

Before you start, make sure you have:

- Python 3.10+
- Node.js 18+
- npm or bun
- The following free API keys (all free tier):
   - [ElevenLabs](https://elevenlabs.io) — speech to text (Scribe v2)
  - [Groq](https://console.groq.com) — AI task extraction
  - [Notion](https://www.notion.so/my-integrations) — kanban board
  - [MeetingBaaS](https://meetingbaas.com) — live meeting bot (optional)

---

## 🚀 Setup Guide

### Step 1 — Clone the repository

```bash
git clone https://github.com/sunayan1/MeetingMind.git
cd MeetingMind
```

---

### Step 2 — Set up Python backend

```bash
# Create and activate virtual environment
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install fastapi uvicorn python-multipart elevenlabs groq requests python-dotenv
```

---

### Step 3 — Set up environment variables

Create a `.env` file in the root of the project:

```bash
touch .env
```

Add your API keys:

```
ELEVENLABS_API_KEY=your_elevenlabs_key_here
GROQ_API_KEY=your_groq_key_here
NOTION_API_KEY=your_notion_key_here
NOTION_DATABASE_ID=your_notion_database_id_here
MEETINGBAAS_API_KEY=your_meetingbaas_key_here
```

---

### Step 4 — Set up Notion database

1. Go to [notion.so](https://notion.so) and create a new page
2. Add a database with these exact columns:

| Column Name | Type |
|---|---|
| Tasks | Title |
| Assignee | Text |
| Due Date | Date |
| Priority | Select (options: High, Medium, Low) |
| Status | Status (options: Not started, In progress, Done) |

3. Go to [notion.so/my-integrations](https://www.notion.so/my-integrations) → create a new integration → copy the API key
4. Open your Notion database → click `···` (top right) → Connections → connect your integration
5. Copy the database ID from the URL:
```
https://notion.so/YOUR-DATABASE-ID?v=...
                   ^^^^^^^^^^^^^^^^
                   copy this part
```

---

### Step 5 — Set up frontend

```bash
cd meeting_mind
npm install --legacy-peer-deps
```

---

### Step 6 — Run the app

Open **two terminals**:

**Terminal 1 — Start backend:**
```bash
cd MeetingMind
source venv/bin/activate
uvicorn api:app --reload
```

Backend runs at: `http://localhost:8000`

**Terminal 2 — Start frontend:**
```bash
cd MeetingMind/frontend
npm run dev
```

Frontend runs at: `http://localhost:8080`

Open `http://localhost:8080` in your browser. 

---

## 📖 How to use

### Option 1 — Upload a recording

1. Go to **Section 01 — Upload Recording**
2. Drag and drop your meeting audio file (MP3, WAV, M4A, MP4)
3. Add participants (name + role)
4. Enter your Notion API key and Database ID
5. Click **Process Meeting**
6. Watch the transcript and extracted tasks appear
7. Check your Notion board — cards are created automatically!

### Option 2 — Live meeting bot

1. Start a Google Meet meeting
2. Go to **Section 02 — Send a Live Bot**
3. Paste your meeting URL
4. Add participants (name + role)
5. Enter your Notion credentials
6. Click **Send Bot**
7. MeetingMind bot joins your meeting and records everything
8. When the meeting ends, tasks are automatically pushed to Notion

---

## 📁 Project structure

```
MeetingMind/
├── api.py              # FastAPI backend — main entry point
├── STT.py              # Speech to text (AssemblyAI)
├── llm.py              # Task extraction (Groq / Llama 3)
├── notion.py           # Notion API integration
├── meetingbaas.py      # Meeting bot (MeetingBaaS)
├── main.py             # CLI pipeline (for testing)
├── .env                # API keys (never commit this!)
├── .gitignore
└── frontend/       # React frontend
    ├── src/
    │   ├── routes/
    │   │   └── index.tsx   # Main page
    │   └── components/
    │       ├── Cursor.tsx
    │       ├── Particles.tsx
    │       └── Reveal.tsx
    └── package.json
```

---

## 🔌 API endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/process-meeting` | Upload audio + process |
| `POST` | `/send-bot` | Send bot to live meeting |
| `GET` | `/bot-status/{bot_id}` | Check bot recording status |
| `GET` | `/` | Health check |

---

## 📄 License

MIT License — free to use, modify, and distribute.
