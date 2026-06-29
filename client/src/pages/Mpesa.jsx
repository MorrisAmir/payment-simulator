import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'

export default function Mpesa() {
  const [phone, setPhone] = useState('')
  const [amount, setAmount] = useState('')
  const [status, setStatus] = useState(null) // null | 'loading' | 'stk_sent' | 'verifying' | 'success' | 'error'
  const [message, setMessage] = useState('')
  const [checkoutRequestID, setCheckoutRequestID] = useState('')
  
  const pollingIntervalRef = useRef(null)

  // Clean up polling if the component unmounts
  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current)
    }
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setStatus('loading')
    setMessage('')
    setCheckoutRequestID('')

    try {
      const res = await axios.post(`${import.meta.env.VITE_API_URL}/mpesa/stkpush`, { phone, amount })
      
      // Safaricom sandbox or backend returns ResponseCode '0' and a CheckoutRequestID
      if (res.data.ResponseCode === '0' || res.data.CheckoutRequestID) {
        const reqId = res.data.CheckoutRequestID
        setCheckoutRequestID(reqId)
        setStatus('stk_sent')
        setMessage('STK Push sent! Please enter your M-Pesa PIN on your phone to complete the payment.')
        
        // Start checking the payment status on your backend
        startPolling(reqId)
      } else {
        setStatus('error')
        setMessage(res.data.errorMessage || 'STK Push failed to initiate. Please try again.')
      }
    } catch (err) {
      setStatus('error')
      setMessage(err.response?.data?.error?.errorMessage || 'Could not connect to M-Pesa. Try again.')
    }
  }

  const startPolling = (reqId) => {
    let attempts = 0
    const maxAttempts = 12 // Poll for 60 seconds (12 * 5s)

    pollingIntervalRef.current = setInterval(async () => {
      attempts++
      if (attempts > maxAttempts) {
        clearInterval(pollingIntervalRef.current)
        setStatus('error')
        setMessage('Payment verification timed out. If you paid, please contact support with your M-Pesa message details.')
        return
      }

      try {
        // Make sure your backend exposes an endpoint to check transaction status by CheckoutRequestID
        const checkRes = await axios.get(`${import.meta.env.VITE_API_URL}/mpesa/status/${reqId}`)
        
        if (checkRes.data.status === 'COMPLETED' || checkRes.data.ResultCode === 0) {
          clearInterval(pollingIntervalRef.current)
          setStatus('success')
          setMessage(`Payment verified successfully! Receipt: ${checkRes.data.MpesaReceiptNumber || 'N/A'}`)
        } else if (checkRes.data.status === 'FAILED' || checkRes.data.ResultCode > 0) {
          clearInterval(pollingIntervalRef.current)
          setStatus('error')
          setMessage(checkRes.data.ResultDesc || 'Payment was cancelled or failed.')
        }
        // If status is still 'PENDING', do nothing and let it loop again
      } catch (err) {
        // Fail silently or log to console during polling to prevent UI crashes if network blips
        console.error("Polling status error:", err)
      }
    }, 5000) // Poll every 5 seconds
  }

  const resetForm = () => {
    if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current)
    setStatus(null)
    setPhone('')
    setAmount('')
    setMessage('')
    setCheckoutRequestID('')
  }

  const inputClass = "w-full bg-neutral-900 border border-neutral-700 text-white rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-green-500 transition-colors placeholder-neutral-600"

  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <Link to="/" onClick={resetForm} className="text-neutral-500 text-sm hover:text-white transition-colors mb-8 inline-flex items-center gap-2">
          ← Back
        </Link>

        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8 mt-4">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-green-600 rounded-xl flex items-center justify-center text-2xl">📱</div>
            <div>
              <h1 className="text-white font-bold text-xl">M-Pesa Payment</h1>
              <p className="text-neutral-500 text-xs">Safaricom Daraja STK Push</p>
            </div>
          </div>

          <div className="bg-green-950 border border-green-900 rounded-lg px-4 py-3 mb-6">
            <p className="text-green-400 text-xs">
              🔒 Sandbox mode — use any Safaricom number. No real money charged.
            </p>
          </div>

          {/* STK Push Sent - Waiting for User Input */}
          {status === 'stk_sent' && (
            <div className="bg-green-950 border border-green-800 rounded-lg px-4 py-4 mb-6">
              <p className="text-green-400 text-sm font-semibold mb-2">✓ Prompt Dispatched</p>
              <p className="text-green-300 text-xs mb-3">{message}</p>
              <div className="flex items-center gap-2 text-green-400 text-xs mt-2 bg-green-900/50 p-2 rounded animate-pulse">
                <span>⏳</span> Waiting for you to complete the transaction on your handset...
              </div>
            </div>
          )}

          {/* Payment Verified Successfully */}
          {status === 'success' && (
            <div className="bg-emerald-950 border border-emerald-800 rounded-lg px-4 py-4 mb-6">
              <p className="text-emerald-400 text-sm font-semibold mb-1">🎉 Payment Confirmed!</p>
              <p className="text-emerald-300 text-xs">{message}</p>
              <button
                onClick={resetForm}
                className="mt-3 text-xs text-emerald-400 hover:text-white transition-colors underline block"
              >
                Make another payment
              </button>
            </div>
          )}

          {/* Error / Failure Message */}
          {status === 'error' && (
            <div className="bg-red-950 border border-red-800 rounded-lg px-4 py-4 mb-6">
              <p className="text-red-400 text-sm font-semibold mb-1">✕ Failed</p>
              <p className="text-red-300 text-xs">{message}</p>
              <button onClick={resetForm} className="mt-2 text-xs text-red-400 underline hover:text-white">Try Again</button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-neutral-400 text-xs uppercase tracking-widest font-medium mb-2">Phone Number</label>
              <input
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="0712345678"
                className={inputClass}
                disabled={status === 'loading' || status === 'stk_sent'}
                required
              />
              <p className="text-neutral-600 text-xs mt-1">Format: 07XXXXXXXX or 2547XXXXXXXX</p>
            </div>
            <div>
              <label className="block text-neutral-400 text-xs uppercase tracking-widest font-medium mb-2">Amount (KES)</label>
              <input
                type="number"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder="100"
                min="1"
                className={inputClass}
                disabled={status === 'loading' || status === 'stk_sent'}
                required
              />
            </div>
            <button
              type="submit"
              disabled={status === 'loading' || status === 'stk_sent'}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold text-sm py-3 rounded-lg transition-colors disabled:opacity-50 mt-2"
            >
              {status === 'loading' && 'Sending STK Push...'}
              {status === 'stk_sent' && 'Awaiting Pin Entry...'}
              {status !== 'loading' && status !== 'stk_sent' && 'Send STK Push'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}