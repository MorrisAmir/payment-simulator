import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import Mpesa from './pages/Mpesa'
import Paypal from './pages/Paypal'
import PaypalSuccess from './pages/PaypalSuccess'
import PaypalCancel from './pages/PaypalCancel'
import Paystack from './pages/Paystack'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/mpesa" element={<Mpesa />} />
        <Route path="/paypal" element={<Paypal />} />
        <Route path="/paypal/success" element={<PaypalSuccess />} />
        <Route path="/paypal/cancel" element={<PaypalCancel />} />
        <Route path="/paystack" element={<Paystack />} />
      </Routes>
    </BrowserRouter>
  )
}