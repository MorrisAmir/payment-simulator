import { useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'

export default function Paystack() {
  const [email, setEmail] = useState('')
  const [amount, setAmount] = useState('')
  const [status, setStatus] = useState(null)
  const [message, setMessage] = useState('')
  const [txData, setTxData] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setStatus('loading')
    setMessage('')

    if (!window.PaystackPop) {
      setStatus('error')
      setMessage('Paystack failed to load. Please refresh the page.')
      return
    }

    const generatedReference = `PST-${Date.now()}`

    try {
      // 1. OPTIONAL OPTIMIZATION: Inform your backend to write a basic tracking shell entry if desired,
      // But Paystack securely verifies references on demand, so we jump directly to framing:
      
      const handler = window.PaystackPop.setup({
        key: import.meta.env.VITE_PAYSTACK_PUBLIC_KEY,
        email,
        amount: parseFloat(amount) * 100, // Paystack operates in minor units (cents/kobo/pesewas)
        currency: 'KES',
        ref: generatedReference,
        callback: async (response) => {
          setStatus('loading')
          setMessage('Verifying payment details with the server...')
          try {
            const res = await axios.get(
              `${import.meta.env.VITE_API_URL}/paystack/verify/${response.reference}`
            )
            if (res.data.data.status === 'success') {
              setStatus('success')
              setTxData(res.data.data)
              setMessage('Payment verified successfully.')
            } else {
              setStatus('error')
              setMessage('Payment verification failed.')
            }
          } catch (err) {
            setStatus('error')
            setMessage('Could not verify payment successfully.')
          }
        },
        onClose: () => {
          setStatus(prev => {
            if (prev !== 'success' && prev !== 'loading') {
              setMessage('Payment interaction closed by user.')
              return 'error'
            }
            return prev
          })
        },
      })
      
      handler.openIframe()
    } catch (err) {
      setStatus('error')
      setMessage('Could not spin up payment interface controller gateway.')
    }
  }

  const inputClass = "w-full bg-neutral-900 border border-neutral-700 text-white rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-indigo-500 transition-colors placeholder-neutral-600"

  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <Link to="/" className="text-neutral-500 text-sm hover:text-white transition-colors mb-8 inline-flex items-center gap-2">
          ← Back
        </Link>

        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8 mt-4">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center text-2xl">💳</div>
            <div>
              <h1 className="text-white font-bold text-xl">Card Payment</h1>
              <p className="text-neutral-500 text-xs">Powered by Paystack</p>
            </div>
          </div>

          <div className="bg-indigo-950 border border-indigo-900 rounded-lg px-4 py-3 mb-6">
            <p className="text-indigo-400 text-xs">
              🔒 Test mode — use test card configuration rules to simulate clearing vectors.
            </p>
          </div>

          {status === 'success' && (
            <div className="bg-green-950 border border-green-800 rounded-lg px-4 py-4 mb-6">
              <p className="text-green-400 text-sm font-semibold mb-1">✓ Payment Successful</p>
              <p className="text-green-300 text-xs">Reference: <span className="font-mono font-bold">{txData?.reference}</span></p>
              <p className="text-green-300 text-xs">Amount: KES {txData ? txData.amount / 100 : amount}</p>
            </div>
          )}

          {status === 'error' && (
            <div className="bg-red-950 border border-red-800 rounded-lg px-4 py-4 mb-6">
              <p className="text-red-400 text-sm font-semibold mb-1">✕ Failed</p>
              <p className="text-red-300 text-xs">{message}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-neutral-400 text-xs uppercase tracking-widest font-medium mb-2">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={inputClass}
                disabled={status === 'loading'}
                required
              />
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
                disabled={status === 'loading'}
                required
              />
            </div>
            <button
              type="submit"
              disabled={status === 'loading'}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm py-3 rounded-lg transition-colors disabled:opacity-50 mt-2"
            >
              {status === 'loading' ? 'Processing Transaction...' : 'Pay with Card'}
            </button>
          </form>
        </div>

        <div className="mt-4 bg-neutral-900 border border-neutral-800 rounded-xl p-4">
          <p className="text-neutral-500 text-xs font-semibold uppercase tracking-widest mb-2">Test Cards</p>
          <div className="space-y-1">
            <p className="text-neutral-400 text-xs font-mono">4084 0840 8408 4081 — Success</p>
            <p className="text-neutral-400 text-xs font-mono">Expiry: any future date · CVV: 408</p>
          </div>
        </div>
      </div>
    </div>
  )
}