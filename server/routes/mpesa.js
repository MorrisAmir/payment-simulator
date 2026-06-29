import express from 'express'
import axios from 'axios'
import dotenv from 'dotenv'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'

dotenv.config()
const router = express.Router()

// Helper function to generate Safaricom MPESA Access Token
async function getMpesaToken() {
  const key = process.env.MPESA_CONSUMER_KEY.trim()
  const secret = process.env.MPESA_CONSUMER_SECRET.trim()
  
  const auth = Buffer.from(`${key}:${secret}`).toString('base64')

  // Using the updated .co.ke sandbox domain path to fix the ENOTFOUND network error
  const response = await axios.get(
    'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials',
    {
      headers: {
        Authorization: `Basic ${auth}`,
      },
    }
  )
  return response.data.access_token
}

// Helper function to get current timestamp formatted as YYYYMMDDHHmmss
function getTimestamp() {
  const date = new Date()
  const pad = (num) => String(num).padStart(2, '0')
  return (
    date.getFullYear() +
    pad(date.getMonth() + 1) +
    pad(date.getDate()) +
    pad(date.getHours()) +
    pad(date.getMinutes()) +
    pad(date.getSeconds())
  )
}

/**
 * 1. POST /api/mpesa/stkpush
 */
router.post('/stkpush', async (req, res) => {
  try {
    let { phone, amount } = req.body
    if (!phone || !amount) {
      return res.status(400).json({ error: 'Phone number and amount are required' })
    }

    if (phone.startsWith('0')) phone = '254' + phone.slice(1)
    if (phone.startsWith('+')) phone = phone.slice(1)

    const token = await getMpesaToken()
    const timestamp = getTimestamp()
    const shortCode = process.env.MPESA_SHORTCODE.trim()
    const passkey = process.env.MPESA_PASSKEY.trim()

    const password = Buffer.from(`${shortCode}${passkey}${timestamp}`).toString('base64')

    // Using the updated .co.ke sandbox domain path for processing requests
    const response = await axios.post(
      'https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest',
      {
        BusinessShortCode: shortCode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerPayBillOnline',
        Amount: Math.round(amount),
        PartyA: phone,
        PartyB: shortCode,
        PhoneNumber: phone,
        CallBackURL: process.env.MPESA_CALLBACK_URL.trim(),
        AccountReference: 'PaymentSim',
        TransactionDesc: 'Simulator STK Push',
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    )

    const merchantRequestId = response.data.MerchantRequestID
    const checkoutRequestId = response.data.CheckoutRequestID

    const db = getFirestore()
    await db.collection('mpesa_payments').doc(checkoutRequestId).set({
      status: 'PENDING',
      merchantRequestId,
      checkoutRequestId,
      phone,
      amount: Math.round(amount),
      createdAt: FieldValue.serverTimestamp(),
    })

    res.json({
      success: true,
      message: 'STK push initiated successfully.',
      checkoutRequestId,
    })
  } catch (err) {
    console.error('M-Pesa STK Push error:', err.response?.data || err.message)
    res.status(500).json({ error: 'Failed to initiate M-Pesa STK Push' })
  }
})

/**
 * 2. POST /api/mpesa/callback
 */
router.post('/callback', async (req, res) => {
  try {
    const callbackData = req.body.Body.stkCallback
    const checkoutRequestId = callbackData.CheckoutRequestID
    const resultCode = callbackData.ResultCode
    const resultDesc = callbackData.ResultDesc

    const db = getFirestore()
    const paymentRef = db.collection('mpesa_payments').doc(checkoutRequestId)

    if (resultCode === 0) {
      const metadataItems = callbackData.CallbackMetadata.Item
      const mpesaReceiptNumber = metadataItems.find((i) => i.Name === 'MpesaReceiptNumber')?.Value
      const transactionDate = metadataItems.find((i) => i.Name === 'TransactionDate')?.Value
      const phoneNumber = metadataItems.find((i) => i.Name === 'PhoneNumber')?.Value

      await paymentRef.update({
        status: 'COMPLETED',
        mpesaReceiptNumber,
        transactionDate,
        phoneNumber,
        resultDesc,
        updatedAt: FieldValue.serverTimestamp(),
      })

      console.log(` M-Pesa Payment Success: ${mpesaReceiptNumber}`)
    } else {
      await paymentRef.update({
        status: 'FAILED',
        resultCode,
        resultDesc,
        updatedAt: FieldValue.serverTimestamp(),
      })

      console.log(`❌ M-Pesa Payment Failed: ${resultDesc}`)
    }

    res.status(200).json({ ResultCode: 0, ResultDesc: 'Callback received successfully' })
  } catch (err) {
    console.error('M-Pesa callback error:', err.message)
    res.status(500).json({ ResultCode: 1, ResultDesc: 'Internal server error processing callback' })
  }
})

/**
 * 3. GET /api/mpesa/status/:checkoutRequestId
 */
router.get('/status/:checkoutRequestId', async (req, res) => {
  try {
    const { checkoutRequestId } = req.params
    const db = getFirestore()
    const doc = await db.collection('mpesa_payments').doc(checkoutRequestId).get()

    if (!doc.exists) {
      return res.status(404).json({ status: 'NOT_FOUND', message: 'No tracking footprint found.' })
    }

    res.json(doc.data())
  } catch (err) {
    console.error('M-Pesa status query error:', err.message)
    res.status(500).json({ error: 'Failed to retrieve transaction status' })
  }
})

export default router