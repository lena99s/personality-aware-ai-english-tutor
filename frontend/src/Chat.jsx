import { useRef, useState, useEffect } from 'react'
import './Chat.css'

const FIRST_QUESTION = 'How was your weekend?'

// examples of questions for llm : TODO - implement a better question strategy 
const TOPICS = [
  'How was your weekend?',
  'What do you usually do to relax after a busy day?',
  'Tell me about a place you would like to visit and why.',
  'What is your favourite meal, and how is it made?',
  'Describe a film or series you enjoyed recently.',
  'What do you like and dislike about the area where you live?',
  'Tell me about a skill you would like to learn.',
  'How do you usually spend your mornings?',
  'Describe a memorable trip or holiday.',
  'What kind of music do you enjoy, and when do you listen to it?',
  'Tell me about a person who has influenced you.',
  'If you could change one thing about your daily routine, what would it be?',
]

// pick a random topic that is different from the current question
const randomTopic = current => {
  const options = TOPICS.filter(t => t !== current)
  return options[Math.floor(Math.random() * options.length)]
}

// icons: TODO - change to a proper icon library
function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10v1a7 7 0 0 0 14 0v-1" />
      <line x1="12" y1="18" x2="12" y2="22" />
    </svg>
  )
}

function StopIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
      <rect x="6" y="6" width="12" height="12" rx="2" />
    </svg>
  )
}

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="12" y1="19" x2="12" y2="5" />
      <polyline points="5 12 12 5 19 12" />
    </svg>
  )
}

function SmallMicIcon() {
  return (
    <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor"
      strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10v1a7 7 0 0 0 14 0v-1" />
    </svg>
  )
}

function RetryIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="1 4 1 10 7 10" />
      <path d="M3.5 15a9 9 0 1 0 2.1-9.4L1 10" />
    </svg>
  )
}

function ContinueIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  )
}

function NextIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="16 3 21 3 21 8" />
      <line x1="4" y1="20" x2="21" y2="3" />
      <polyline points="21 16 21 21 16 21" />
      <line x1="15" y1="15" x2="21" y2="21" />
      <line x1="4" y1="4" x2="9" y2="9" />
    </svg>
  )
}

// format recording timestamps
const formatTime = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export default function Chat() {
  // kind: "question" / "feedback" / "info" / "choice"
  const [messages, setMessages] = useState([{ role: 'tutor', kind: 'question', text: FIRST_QUESTION }])
  const [input, setInput] = useState('')
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [status, setStatus] = useState('')   // cues such as thinking, transcribing, etc.
  const recorder = useRef(null)
  const chunks = useRef([])
  const bottom = useRef(null)
  const currentQuestion = useRef(FIRST_QUESTION)  
  const lastAnswer = useRef('')         

  // scroll to the latest
  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, status])

  // recording timer
  useEffect(() => {
    if (!recording) return
    setSeconds(0)
    const id = setInterval(() => setSeconds(s => s + 1), 1000)
    return () => clearInterval(id)
  }, [recording])

  const addTutor = (text, kind = 'info') =>
    setMessages(m => [...m, { role: 'tutor', kind, text }])

  const addChoice = text =>
    setMessages(m => [...m, { role: 'learner', kind: 'choice', text }])

  // ask a new question and remember it as the current one
  function askQuestion(question, intro = '') {
    currentQuestion.current = question
    addTutor(intro ? `${intro} ${question}` : question, 'question')
  }

  // ---- shared: send an answer (typed or transcribed) for feedback ----
  async function submitAnswer(text, source, words = null) {
    const question = currentQuestion.current
    lastAnswer.current = text
    setMessages(m => [...m, { role: 'learner', text, source, words }])
    setStatus('Thinking...')
    try {
      const res = await fetch('/api/feedback/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, transcript: text }),
      })
      const data = await res.json()
      if (data.feedback) addTutor(data.feedback, 'feedback')
      else addTutor(data.error || 'Something went wrong.')
    } catch {
      addTutor('Could not reach the server.')
    }
    setStatus('')
  }

  // choices shown after feedback 

  // repeat the same question
  function improveAnswer() {
    addChoice('Improve my answer')
    askQuestion(currentQuestion.current, 'Have another go:')
  }

  // ask the LLM for a follow-up (based on the learner's answer)
  async function continueTopic() {
    addChoice('Continue this topic')
    setStatus('Thinking...')
    try {
      const res = await fetch('/api/followup/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: currentQuestion.current, answer: lastAnswer.current }),
      })
      const data = await res.json()
      if (data.question) askQuestion(data.question)
      else addTutor(data.error || 'Could not think of a follow-up question.')
    } catch {
      addTutor('Could not reach the server.')
    }
    setStatus('')
  }

  // pick a new random topic
  function nextQuestion() {
    addChoice('Next question')
    askQuestion(randomTopic(currentQuestion.current))
  }

  // text input 
  function sendText(e) {
    e.preventDefault()
    if (!input.trim()) return
    submitAnswer(input.trim(), 'text')
    setInput('')
  }

  // voice input
  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      recorder.current = new MediaRecorder(stream)
      chunks.current = []
      recorder.current.ondataavailable = e => chunks.current.push(e.data)
      recorder.current.onstop = () => {
        stream.getTracks().forEach(t => t.stop())   // turn the mic off
        sendAudio(new Blob(chunks.current, { type: 'audio/webm' }))
      }
      recorder.current.start()
      setRecording(true)
    } catch {
      addTutor('Microphone access was denied. You can still type your answer.')
    }
  }

  function stopRecording() {
    recorder.current?.stop()
    setRecording(false)
  }

  async function sendAudio(blob) {
    setStatus('Transcribing...')
    const form = new FormData()
    form.append('audio', blob, 'answer.webm')
    try {
      const res = await fetch('/api/transcribe/', { method: 'POST', body: form })
      const data = await res.json()
      if (!data.text) {
        setStatus('')
        addTutor(data.error || "Sorry, I didn't catch that. Try again?")
        return
      }
      submitAnswer(data.text, 'voice', data.words)
    } catch {
      setStatus('')
      addTutor('Could not reach the server.')
    }
  }

  const busy = !!status
  const lastMessage = messages[messages.length - 1]
  const showChoices = lastMessage?.kind === 'feedback' && !busy && !recording

  return (
    <div className="chat">
      <header className="chat-header">
        <div className="avatar" aria-hidden="true">T</div>
        <div>
          <h1 className="chat-title">chat</h1>
          <p className="chat-subtitle">test chat #1</p>
        </div>
      </header>

      <div className="messages">
        {messages.map((m, i) => (
          <div key={i} className={`bubble ${m.role} ${m.kind || ''}`}>
            {m.source === 'voice' && (
              <span className="tag">
                <SmallMicIcon />
                Transcribed
              </span>
            )}
            {m.text}
            {m.words && (
              <details className="words">
                <summary>Word timings</summary>
                <div className="words-list">
                  {m.words.map((w, j) => (
                    <div key={j} className="word-row">
                      <span className="word-time">{w.start.toFixed(2)}–{w.end.toFixed(2)}s</span>
                      <span>{w.word}</span>
                    </div>
                  ))}
                </div>
              </details>
            )}
          </div>
        ))}

        {showChoices && (
          <div className="choices" role="group" aria-label="What would you like to do next?">
            <button type="button" className="choice-btn" onClick={improveAnswer}>
              <RetryIcon />
              Improve my answer
            </button>
            <button type="button" className="choice-btn" onClick={continueTopic}>
              <ContinueIcon />
              Continue this topic
            </button>
            <button type="button" className="choice-btn" onClick={nextQuestion}>
              <NextIcon />
              Next question
            </button>
          </div>
        )}

        {status && (
          <div className="bubble tutor status" aria-live="polite">
            <span className="dots" aria-hidden="true"><i /><i /><i /></span>
            {status}
          </div>
        )}
        <div ref={bottom} />
      </div>

      <form className="composer" onSubmit={sendText}>
        {recording ? (
          <div className="recording-bar" aria-live="polite">
            <span className="rec-dot" aria-hidden="true" />
            Recording
            <span className="rec-time">{formatTime(seconds)}</span>
          </div>
        ) : (
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Type your answer or use the microphone"
            disabled={busy}
          />
        )}

        {recording ? (
          <button type="button" className="icon-btn stop" onClick={stopRecording}
            aria-label="Stop recording" title="Stop recording">
            <StopIcon />
          </button>
        ) : (
          <button type="button" className="icon-btn mic" onClick={startRecording}
            disabled={busy} aria-label="Record answer" title="Record answer">
            <MicIcon />
          </button>
        )}

        <button type="submit" className="icon-btn send"
          disabled={!input.trim() || recording || busy}
          aria-label="Send" title="Send">
          <SendIcon />
        </button>
      </form>
    </div>
  )
}