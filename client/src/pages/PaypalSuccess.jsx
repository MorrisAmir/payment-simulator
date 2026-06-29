import { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import axios from 'axios'

export default function PaypalSuccess() {
  const [searchParams] = useSearchParams()
  const [status, setStatus] = useState('loading')
  const [data, setData] = useState(null)

  useEffect(() => {
    const orderId = searchParams.get('token') // PayPal maps order ID to the 'token' param
    if (!orderId) { setStatus('error'); return }

    axios.post(`${import.meta.env.VITE_API_URL}/paypal/capture-order`, { orderId })
      .then(res => {
        setData(res.data)
        setStatus(res.data.status === 'COMPLETED' ? 'success' : 'error')
      })
      .catch((err) => {
        console.error("Capture call error:", err)
        setStatus('error')
      })
  }, [searchParams])

  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-neutral-900 border border-neutral-800 rounded-2xl p-8 text-center">
        {status === 'loading' && (
          <>
            <div className="w-10 h-10 border-2 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-white font-semibold">Capturing payment...</p>
          </>
        )}
        {status === 'success' && (
          <>
            <div className="w-16 h-16 bg-green-600 rounded-full flex items-center justify-center text-3xl mx-auto mb-4">✓</div>
            <h1 className="text-white text-2xl font-bold mb-2">Payment Successful</h1>
            <p className="text-neutral-500 text-sm mb-2">PayPal Order ID: <span className="text-white font-mono text-xs">{data?.id}</span></p>
            <p className="text-neutral-500 text-sm mb-6">Status: <span className="text-green-400 font-semibold">{data?.status}</span></p>
            <Link to="/" className="bg-white text-black font-semibold text-sm px-6 py-2.5 rounded-lg hover:bg-neutral-200 transition-colors">
              Back to Home
            </Link>
          </>
        )}
        {status === 'error' && (
          <>
            <div className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center text-3xl mx-auto mb-4">✕</div>
            <h1 className="text-white text-2xl font-bold mb-2">Payment Failed</h1>
            <p className="text-neutral-500 text-sm mb-6">Could not capture your PayPal payment.</p>
            <Link to="/paypal" className="bg-white text-black font-semibold text-sm px-6 py-2.5 rounded-lg hover:bg-neutral-200 transition-colors">
              Try Again
            </Link>
          </>
        )}
      </div>
    </div>
  )
}