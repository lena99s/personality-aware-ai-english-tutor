import { useEffect, useState } from 'react'

export default function App() {
  const [status, setStatus] = useState('checking...')

  // fetch and check /health 
  useEffect(() => {
    fetch('/api/health/')
      .then(r => r.json())
      .then(d => setStatus(d.status))
      .catch(() => setStatus('backend not reachable'))
  }, [])

  return <h1>backend check: {status}</h1>
}