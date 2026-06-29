import express from 'express'
import axios from 'axios'
import dotenv from 'dotenv'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'
import crypto from 'crypto'

dotenv.config()
const router = express.Router()

// Verify transaction
router.get('/verify/:reference', async (req, res) => {
  try {
    const { reference } = req.params

    const response = await axios.get(
      `https://api.paystack.co/transaction/verify/${reference}`,
      { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` } }
    )

    const txData = response.data.data
    const db = getFirestore()
    const paymentRef = db.collection('paystack_payments').doc(reference)

    if (txData.status === 'success') {
      await paymentRef.set({
        status: 'COMPLETED',
        reference: txData.reference,
        amount: txData.amount,
        currency: txData.currency,
        email: txData.customer.email,
        channel: txData.channel,
        gateway_response: txData.gateway_response,
        updatedAt: FieldValue.serverTimestamp()
      }, { merge: true })
    } else {
      await paymentRef.set({
        status: 'FAILED',
        reference: reference,
        gateway_response: txData.gateway_response,
        updatedAt: FieldValue.serverTimestamp()
      }, { merge: true })
    }

    res.json(response.data)
  } catch (err) {
    console.error('Paystack verify error:', err.response?.data || err.message)
    res.status(500).json({ error: 'Verification failed' })
  }
})

// Webhook listener
router.post('/webhook', async (req, res) => {
  try {
    const hash = crypto
      .createHmac('sha512', process.env.PAYSTACK_SECRET_KEY)
      .update(JSON.stringify(req.body))
      .digest('hex')

    if (hash !== req.headers['x-paystack-signature']) {
      return res.status(401).json({ error: 'Invalid webhook signature' })
    }

    const event = req.body

    if (event.event === 'charge.success') {
      const txData = event.data
      const reference = txData.reference

      const db = getFirestore()
      await db.collection('paystack_payments').doc(reference).set({
        status: 'COMPLETED',
        reference: reference,
        amount: txData.amount,
        currency: txData.currency,
        email: txData.customer.email,
        channel: txData.channel,
        gateway_response: txData.gateway_response,
        updatedAt: FieldValue.serverTimestamp()
      }, { merge: true })
    }

    res.status(200).json({ status: 'success' })
  } catch (error) {
    console.error('Paystack webhook error:', error)
    res.status(500).json({ error: 'Internal Webhook failure' })
  }
})

export default router