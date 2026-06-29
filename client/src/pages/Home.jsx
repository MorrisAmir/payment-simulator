import { Link } from 'react-router-dom'

export default function Home() {
  const methods = [
    {
      to: '/mpesa',
      name: 'M-Pesa',
      description: 'Instant mobile money payments. Enter your phone number and confirm with your M-Pesa PIN.',
      color: 'bg-green-600',
      logo: '📱',
      tag: 'Mobile Money',
      time: 'Instant',
    },
    {
      to: '/paypal',
      name: 'PayPal',
      description: 'Pay securely using your PayPal account. Trusted by millions worldwide.',
      color: 'bg-blue-600',
      logo: '🅿',
      tag: 'Online Wallet',
      time: 'Instant',
    },
    {
      to: '/paystack',
      name: 'Card Payment',
      description: 'Pay with Visa, Mastercard or any debit card. Fast, safe and encrypted.',
      color: 'bg-indigo-600',
      logo: '💳',
      tag: 'Debit / Credit Card',
      time: 'Instant',
    },
  ]

  return (
    <div className="min-h-screen bg-neutral-950 flex flex-col">

      {/* Navbar */}
      <nav className="border-b border-neutral-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-yellow-400 rounded-lg flex items-center justify-center">
            <span className="text-black text-sm font-black">$</span>
          </div>
          <span className="text-white font-bold text-lg tracking-tight">Cha-Ching</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
          <span className="text-neutral-400 text-xs">All systems operational</span>
        </div>
      </nav>

      {/* Hero */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-16">
        <div className="w-full max-w-3xl">

          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-2 bg-yellow-400 bg-opacity-10 border border-yellow-400 border-opacity-20 rounded-full px-4 py-1.5 mb-6">
              <span className="text-yellow-400 text-xs font-semibold">🔒 256-bit SSL Encryption</span>
            </div>
            <h1 className="text-white text-5xl font-bold mb-4 tracking-tight">
              Fast, secure payments.<br />
              <span className="text-yellow-400">Your way.</span>
            </h1>
            <p className="text-neutral-400 text-base max-w-md mx-auto leading-relaxed">
              Choose how you want to pay. M-Pesa, PayPal or card — all in one place, all in seconds.
            </p>
          </div>

          {/* Payment method cards */}
          <div className="grid md:grid-cols-3 gap-4 mb-10">
            {methods.map(m => (
              <Link
                key={m.to}
                to={m.to}
                className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 hover:border-neutral-600 transition-all hover:-translate-y-1 group relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 w-24 h-24 rounded-full opacity-5"
                  style={{ background: m.color === 'bg-green-600' ? '#16a34a' : m.color === 'bg-blue-600' ? '#2563eb' : '#4f46e5', transform: 'translate(30%, -30%)' }}
                />
                <div className={`w-12 h-12 ${m.color} rounded-xl flex items-center justify-center text-2xl mb-4`}>
                  {m.logo}
                </div>
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-white font-bold text-lg">{m.name}</h2>
                  <span className="text-xs bg-neutral-800 text-neutral-400 px-2 py-0.5 rounded-full">{m.time}</span>
                </div>
                <p className="text-neutral-500 text-sm leading-relaxed mb-4">{m.description}</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs bg-neutral-800 border border-neutral-700 text-neutral-400 px-2.5 py-1 rounded-full">
                    {m.tag}
                  </span>
                  <span className="text-white text-sm font-medium group-hover:translate-x-1 transition-transform inline-block">→</span>
                </div>
              </Link>
            ))}
          </div>

          {/* Trust badges */}
          <div className="flex items-center justify-center gap-8 flex-wrap">
            <div className="flex items-center gap-2 text-neutral-600 text-xs">
              <span>🔒</span> Secure & Encrypted
            </div>
            <div className="flex items-center gap-2 text-neutral-600 text-xs">
              <span>⚡</span> Instant Processing
            </div>
            <div className="flex items-center gap-2 text-neutral-600 text-xs">
              <span>🌍</span> Multi-Currency Support
            </div>
            <div className="flex items-center gap-2 text-neutral-600 text-xs">
              <span>✓</span> PCI DSS Compliant
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-neutral-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 bg-yellow-400 rounded flex items-center justify-center">
            <span className="text-black text-xs font-black">$</span>
          </div>
          <span className="text-neutral-500 text-xs">© 2026 Cha-Ching. All rights reserved.</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-neutral-600 text-xs">Privacy Policy</span>
          <span className="text-neutral-600 text-xs">Terms of Service</span>
          <span className="text-neutral-600 text-xs">Support</span>
        </div>
      </footer>
    </div>
  )
}