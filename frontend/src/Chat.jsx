import { useRef, useState, useEffect } from 'react'
import './Chat.css'

const FIRST_QUESTION = 'How was your weekend?'

// icons : TODO - change to a proper icon library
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

// seconds formatting for timestamps
const formatTime = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export default function Chat() {
  const [messages, setMessages] = useState([{ role: 'tutor', text: FIRST_QUESTION }])
  const [input, setInput] = useState('')
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [status, setStatus] = useState('')   // cues such as transcribing, thinking, etc.
  const recorder = useRef(null)
  const chunks = useRef([])
  const bottom = useRef(null)

  // scroll to the latest message 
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

  // last question asked by tutor
  const lastQuestion = () =>
    [...messages].reverse().find(m => m.role === 'tutor')?.text || ''

  // submitting answer to the server and getting feedback
  async function submitAnswer(text, source, words = null) {
    const question = lastQuestion()
    setMessages(m => [...m, { role: 'learner', text, source, words }])
    setStatus('Thinking')
    try {
      const res = await fetch('/api/feedback/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, transcript: text }),
      })
      const data = await res.json()
      setMessages(m => [...m, { role: 'tutor', text: data.feedback || data.error }])
    } catch {
      setMessages(m => [...m, { role: 'tutor', text: 'Could not reach the server.' }])
    }
    setStatus('')
  }

  // text input submission
  function sendText(e) {
    e.preventDefault()
    if (!input.trim()) return
    submitAnswer(input.trim(), 'text')
    setInput('')
  }

  // voice input submission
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
      setMessages(m => [...m, {
        role: 'tutor',
        text: 'Microphone access was denied. You can still type your answer.',
      }])
    }
  }

  // audio settings (sending and stopping)
  function stopRecording() {
    recorder.current?.stop()
    setRecording(false)
  }

  async function sendAudio(blob) {
    setStatus('Transcribing')
    const form = new FormData()
    form.append('audio', blob, 'answer.webm')
    try {
      const res = await fetch('/api/transcribe/', { method: 'POST', body: form })
      const data = await res.json()
      if (!data.text) {
        setStatus('')
        setMessages(m => [...m, { role: 'tutor', text: data.error || "Sorry, I didn't catch that. Try again?" }])
        return
      }
      submitAnswer(data.text, 'voice', data.words)
    } catch {
      setStatus('')
      setMessages(m => [...m, { role: 'tutor', text: 'Could not reach the server.' }])
    }
  }

  const busy = !!status

  return (
    <div className="chat">
      <header className="chat-header">
        <div className="avatar" aria-hidden="true">T</div>
        <div>
          <h1 className="chat-title">Chat</h1>
          <p className="chat-subtitle">test chat #1</p>
        </div>
      </header>

      <div className="messages">
        {messages.map((m, i) => (
          <div key={i} className={`bubble ${m.role}`}>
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