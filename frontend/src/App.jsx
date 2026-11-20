import { useState } from 'react'

// testing ollama for text response
export default function App() {
  const [question] = useState('How was your weekend?')
  const [answer, setAnswer] = useState('')
  const [feedback, setFeedback] = useState('')
  const [loading, setLoading] = useState(false)

  async function getFeedback() {
    setLoading(true)
    setFeedback('')
    const res = await fetch('/api/feedback/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, transcript: answer }),
    })
    const data = await res.json()
    setFeedback(data.feedback || data.error)
    setLoading(false)
  }

  return (
    <div>
      <h2>{question}</h2>
      <textarea rows={4} style={{ width: '100%' }} value={answer}
        onChange={e => setAnswer(e.target.value)} placeholder="Type your answer (voice comes later)" />
      <button onClick={getFeedback} disabled={loading || !answer}>
        {loading ? 'Thinking...' : 'Get feedback'}
      </button>
      {feedback && <p style={{ whiteSpace: 'pre-wrap' }}>{feedback}</p>}
    </div>
  )
}