import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'

export default function Paypal() {
  const [amount, setAmount] = useState('')
  const [status, setStatus] = useState(null) // null | 'loading' | 'redirected' | 'success' | 'error'
  const [message, setMessage] = useState('')
  const [orderId, setOrderId] = useState('')

  const pollingIntervalRef = useRef(null)

  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current)
    }
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setStatus('loading')
    setMessage('')
    setOrderId('')

    try {
      const res = await axios.post(`${import.meta.env.VITE_API_URL}/paypal/create-order`, {
        amount,
        currency: 'USD',
      })

      if (res.data.approvalUrl && res.data.id) {
        const id = res.data.id
        setOrderId(id)
        
        // Open PayPal authentication window
        window.open(res.data.approvalUrl, '_blank')
        
        setStatus('redirected')
        setMessage('PayPal window launched! Authenticate your credentials to complete processing.')
        
        // Begin monitoring Firestore records via our backend
        startPolling(id)
      } else {
        setStatus('error')
        setMessage('Could not get PayPal approval URL.')
      }
    } catch (err) {
      setStatus('error')
      setMessage(err.response?.data?.error || 'Could not connect to PayPal.')
    }
  }

  const startPolling = (id) => {
    let attempts = 0
    const maxAttempts = 36 // Poll for 3 minutes (36 * 5s)

    pollingIntervalRef.current = setInterval(async () => {
      attempts++
      if (attempts > maxAttempts) {
        clearInterval(pollingIntervalRef.current)
        setStatus('error')
        setMessage('Verification timed out. If your payment window succeeded, look up transaction parameters inside your log records.')
        return
      }

      try {
        const checkRes = await axios.get(`${import.meta.env.VITE_API_URL}/paypal/status/${id}`)
        
        if (checkRes.data.status === 'COMPLETED') {
          clearInterval(pollingIntervalRef.current)
          setStatus('success')
          setMessage(`Funds authorized successfully! Capture Transaction ID: ${checkRes.data.captureId || 'N/A'}`)
        } else if (checkRes.data.status === 'FAILED') {
          clearInterval(pollingIntervalRef.current)
          setStatus('error')
          setMessage('PayPal authorization was abandoned, declined, or dropped.')
        }
      } catch (err) {
        console.error("PayPal status lookup failure:", err)
      }
    }, 5000)
  }

  const resetForm = () => {
    if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current)
    setStatus(null)
    setAmount('')
    setMessage('')
    setOrderId('')
  }

  const inputClass = "w-full bg-neutral-900 border border-neutral-700 text-white rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-blue-500 transition-colors placeholder-neutral-600"

  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <Link to="/" onClick={resetForm} className="text-neutral-500 text-sm hover:text-white transition-colors mb-8 inline-flex items-center gap-2">
          ← Back
        </Link>

        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8 mt-4">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center text-2xl">🅿</div>
            <div>
              <h1 className="text-white font-bold text-xl">PayPal Payment</h1>
              <p className="text-neutral-500 text-xs">PayPal Sandbox Checkout</p>
            </div>
          </div>

          <div className="bg-blue-950 border border-blue-900 rounded-lg px-4 py-3 mb-6">
            <p className="text-blue-400 text-xs">
              🔒 Sandbox mode — use your sandbox buyer account to complete payment.
            </p>
          </div>

          {status === 'error' && (
            <div className="bg-red-950 border border-red-800 rounded-lg px-4 py-4 mb-6">
              <p className="text-red-400 text-sm font-semibold mb-1">✕ Failed</p>
              <p className="text-red-300 text-xs">{message}</p>
              <button onClick={resetForm} className="mt-2 text-xs text-red-400 underline hover:text-white">Try Again</button>
            </div>
          )}

          {status === 'redirected' && (
            <div className="bg-blue-950 border border-blue-800 rounded-lg px-4 py-4 mb-6">
              <p className="text-blue-400 text-sm font-semibold mb-1">↗ PayPal Opened</p>
              <p className="text-blue-300 text-xs mb-3">{message}</p>
              <div className="flex items-center gap-2 text-blue-400 text-xs mt-2 bg-blue-900/50 p-2 rounded animate-pulse">
                <span>⏳</span> Waiting for authentication and return redirect capture...
              </div>
              <button onClick={resetForm} className="mt-4 text-xs text-blue-400 hover:text-white transition-colors underline block">
                Cancel and reset form
              </button>
            </div>
          )}

          {status === 'success' && (
            <div className="bg-emerald-950 border border-emerald-800 rounded-lg px-4 py-4 mb-6">
              <p className="text-emerald-400 text-sm font-semibold mb-1">🎉 Order Captured!</p>
              <p className="text-emerald-300 text-xs">{message}</p>
              <button onClick={resetForm} className="mt-3 text-xs text-emerald-400 hover:text-white transition-colors underline block">
                Make another payment
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-neutral-400 text-xs uppercase tracking-widest font-medium mb-2">Amount (USD)</label>
              <input
                type="number"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder="10.00"
                min="1"
                step="0.01"
                className={inputClass}
                disabled={status === 'loading' || status === 'redirected'}
                required
              />
            </div>
            <button
              type="submit"
              disabled={status === 'loading' || status === 'redirected'}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm py-3 rounded-lg transition-colors disabled:opacity-50 mt-2"
            >
              {status === 'loading' && 'Redirecting to PayPal...'}
              {status === 'redirected' && 'Awaiting Authorization...'}
              {status !== 'loading' && status !== 'redirected' && 'Pay with PayPal'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}