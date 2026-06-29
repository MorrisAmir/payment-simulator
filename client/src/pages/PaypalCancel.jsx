import { useEffect } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import axios from 'axios'

export default function PaypalCancel() {
  const [searchParams] = useSearchParams()

  useEffect(() => {
    const orderId = searchParams.get('token')
    if (orderId) {
      axios.post(`${import.meta.env.VITE_API_URL}/paypal/cancel-order`, { orderId })
        .catch(err => console.error("Error logging cancellation tracking status:", err))
    }
  }, [searchParams])

  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-neutral-900 border border-neutral-800 rounded-2xl p-8 text-center">
        <div className="w-16 h-16 bg-neutral-800 rounded-full flex items-center justify-center text-3xl mx-auto mb-4">✕</div>
        <h1 className="text-white text-2xl font-bold mb-2">Payment Cancelled</h1>
        <p className="text-neutral-500 text-sm mb-6">You cancelled the PayPal payment.</p>
        <div className="flex gap-3 justify-center">
          <Link to="/paypal" className="bg-white text-black font-semibold text-sm px-6 py-2.5 rounded-lg hover:bg-neutral-200 transition-colors">
            Try Again
          </Link>
          <Link to="/" className="bg-neutral-800 text-white font-semibold text-sm px-6 py-2.5 rounded-lg hover:bg-neutral-700 transition-colors">
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  )
}