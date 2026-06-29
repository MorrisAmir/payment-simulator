import express from 'express'
import axios from 'axios'
import dotenv from 'dotenv'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'

dotenv.config()
const router = express.Router()

async function getAccessToken() {
  const auth = Buffer.from(
    `${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`
  ).toString('base64')

  const res = await axios.post(
    `${process.env.PAYPAL_BASE_URL}/v1/oauth2/token`,
    'grant_type=client_credentials',
    {
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  )
  return res.data.access_token
}

// Create order
router.post('/create-order', async (req, res) => {
  try {
    const { amount, currency = 'USD' } = req.body
    if (!amount) return res.status(400).json({ error: 'Amount is required' })

    const token = await getAccessToken()

    const response = await axios.post(
      `${process.env.PAYPAL_BASE_URL}/v2/checkout/orders`,
      {
        intent: 'CAPTURE',
        purchase_units: [{ amount: { currency_code: currency, value: amount } }],
        application_context: {
          return_url: 'http://localhost:5173/paypal/success',
          cancel_url: 'http://localhost:5173/paypal/cancel',
        },
      },
      { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
    )

    const orderId = response.data.id
    const approvalUrl = response.data.links.find(l => l.rel === 'approve')?.href

    const db = getFirestore()
    await db.collection('paypal_payments').doc(orderId).set({
      status: 'PENDING',
      amount: amount,
      currency: currency,
      createdAt: FieldValue.serverTimestamp()
    })

    res.json({ id: orderId, approvalUrl })
  } catch (err) {
    console.error('PayPal create order error:', err.response?.data || err.message)
    res.status(500).json({ error: 'Could not create PayPal order' })
  }
})

// Capture order
router.post('/capture-order', async (req, res) => {
  let { orderId } = req.body
  try {
    if (!orderId) return res.status(400).json({ error: 'Order ID is required' })

    const token = await getAccessToken()

    const response = await axios.post(
      `${process.env.PAYPAL_BASE_URL}/v2/checkout/orders/${orderId}/capture`,
      {},
      { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
    )

    const db = getFirestore()
    if (response.data.status === 'COMPLETED') {
      const captureId = response.data.purchase_units[0].payments.captures[0].id

      await db.collection('paypal_payments').doc(orderId).update({
        status: 'COMPLETED',
        captureId: captureId,
        updatedAt: FieldValue.serverTimestamp()
      })
    } else {
      await db.collection('paypal_payments').doc(orderId).update({
        status: 'FAILED',
        updatedAt: FieldValue.serverTimestamp()
      })
    }

    res.json(response.data)
  } catch (err) {
    console.error('PayPal capture error:', err.response?.data || err.message)
    if (orderId) {
      const db = getFirestore()
      await db.collection('paypal_payments').doc(orderId).set({ status: 'FAILED' }, { merge: true })
    }
    res.status(500).json({ error: 'Could not capture PayPal payment' })
  }
})

// Cancel order
router.post('/cancel-order', async (req, res) => {
  try {
    const { orderId } = req.body
    if (!orderId) return res.status(400).json({ error: 'Order ID is required' })

    const db = getFirestore()
    await db.collection('paypal_payments').doc(orderId).update({
      status: 'FAILED',
      ResultDesc: 'Payment cancelled by user.',
      updatedAt: FieldValue.serverTimestamp()
    })

    res.json({ success: true, message: 'Cancellation synchronized.' })
  } catch (err) {
    console.error('PayPal cancel sync error:', err.message)
    res.status(500).json({ error: 'Failed to update cancellation data' })
  }
})

// Poll status
router.get('/status/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params
    const db = getFirestore()
    const doc = await db.collection('paypal_payments').doc(orderId).get()

    if (!doc.exists) {
      return res.status(404).json({ status: 'NOT_FOUND', message: 'Tracking record missing.' })
    }

    res.json(doc.data())
  } catch (error) {
    res.status(500).json({ error: 'Failed to look up document status' })
  }
})

export default router