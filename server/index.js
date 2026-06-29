import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

// Clean, native ESM imports for Firebase Admin
import { initializeApp, cert } from 'firebase-admin/app'

// Fix for __dirname in ES Modules environment
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config()

const app = express()
app.use(cors())
app.use(express.json())

// 1. INITIALIZE FIREBASE SAFELY
const serviceAccountPath = path.join(__dirname, 'config', 'serviceAccountKey.json')

try {
  if (fs.existsSync(serviceAccountPath)) {
    const rawKey = fs.readFileSync(serviceAccountPath, 'utf8')
    initializeApp({
      credential: cert(JSON.parse(rawKey))
    })
    console.log("✓ Firebase initialized successfully via serviceAccountKey.json")
  } else if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    initializeApp({
      credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT))
    })
    console.log("✓ Firebase initialized successfully via environment fallback string")
  } else {
    console.warn("⚠️ Firebase configuration missing. Database writes will fail.")
  }
} catch (error) {
  console.error("❌ Critical Error initializing Firebase App:", error.message)
}

// 2. ATTACH ROUTERS
import mpesaRoutes from './routes/mpesa.js'
import paypalRoutes from './routes/paypal.js'
import paystackRoutes from './routes/paystack.js'

app.use('/api/mpesa', mpesaRoutes)
app.use('/api/paypal', paypalRoutes)
app.use('/api/paystack', paystackRoutes)

app.get('/', (req, res) => res.json({ status: 'Payment Simulator API running' }))

// Set port to 4000 to cleanly match your ngrok configuration
const PORT = process.env.PORT || 4000
app.listen(PORT, () => console.log(`Server running on port ${PORT}`))