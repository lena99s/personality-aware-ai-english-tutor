# Personality-Aware AI English Tutor

A voice-based English speaking practice app for learners of English as a second language. Learners answer conversation questions by speaking or typing, and an LLM tutor gives short, helpful feedback on their answer.

This app is part of an ongoing COM3610 Dissertation Project module at the University of Sheffield, *Personality-Aware AI English Tutors: Adaptive Teaching Strategies with Large Language Models*, by Olena Shevchenko, supervised by Zheng Yuan. 

> **Note:** This project is still in development, so features may change.

## What it does

- **Speak or type your answer.** Record an answer with the microphone, or type it if you prefer.
- **Speech-to-text.** Spoken answers are transcribed with [Whisper](https://github.com/openai/whisper), including timings for each word. 
- **Feedback on your answer.** A local language model, using [Ollama](https://ollama.com).
- **Choose what to do next.** After each piece of feedback, you can:
  - **Improve my answer**: try the same question again
  - **Continue this topic**: get a follow-up question based on your answer
  - **Next question**: move on to a new random topic

## Tech stack

| Feature | Tech Stack|
|---|---|
| Frontend | React (Vite) |
| Audio recording | MediaRecorder API |
| Backend | Django, Django REST Framework |
| API docs | drf-spectacular |
| Speech-to-text | OpenAI Whisper, ffmpeg |
| Language model | Gemma 3 (4B) via Ollama |

## Prerequisites

- [Python](https://www.python.org/downloads/) 3.10 or later
- [Node.js](https://nodejs.org/) 18 or later
- [Ollama](https://ollama.com/download)
- [ffmpeg](https://ffmpeg.org/download.html) 

Check if they are installed with the following commands: 

```bash
python --version
node --version
ollama --version
ffmpeg -version
```

## Setup

### 1. Clone the repository

```bash
git clone https://github.com/lena99s/personality-aware-ai-english-tutor.git
```

### 2. Install Ollama Gemma language model

```bash
ollama pull gemma3:4b
```

It should start running on background by default. If it is not running, try running: 

```bash
ollama serve
```

### 3. Backend setup

```bash
cd backend
python -m venv venv
```

Activate the virtual environment:

```bash
# macOS / Linux
source venv/bin/activate

# Windows
venv\Scripts\activate
```

Install the dependencies and start the server:

```bash
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

The API runs at http://localhost:8000

### 4. Frontend setup

Open a new terminal and run:

```bash
cd frontend
npm install
npm run dev
```

### 5. Open the app

Go to **http://localhost:5173** in your browser. When asked, allow microphone access to answer by speaking. You can also type your answers at any time.

## Environment variables

The backend can be configured with the following environment variables. Both are optional; if they are not set, the defaults are used.

| Variable | Default | Description |
|---|---|---|
| `OLLAMA_HOST` | `http://localhost:11434` | Address of the Ollama server |
| `OLLAMA_MODEL` | `gemma3:4b` | Ollama model used for feedback and follow-up questions |

To use a different model, pull it first and then set the variable before starting the backend:

```bash
ollama pull llama3

# macOS / Linux
export OLLAMA_MODEL=llama3

# Windows (PowerShell)
$env:OLLAMA_MODEL="llama3"

python manage.py runserver
```

## Current API endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health/` | Check the API is running |
| `POST` | `/api/transcribe/` | Transcribe an audio answer with word timestamps |
| `POST` | `/api/feedback/` | Get feedback on a learner's answer |
| `POST` | `/api/followup/` | Get a follow-up question based on the learner's answer |

Interactive API documentation is generated with drf-spectacular.