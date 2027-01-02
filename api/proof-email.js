const nodemailer = require('nodemailer')

/**
 * Bank-transfer transaction proof email for Sam's sister sites
 * (RegVerify first, 2 Jan 2027 PKT). Those sites cannot take Gmail
 * env vars right now and FormSubmit's domain went offline, so proof
 * posts here and is emailed as an attachment using this project's
 * existing Gmail env vars. Recipient: NOTIFY_EMAIL_TO env, falling
 * back to car.check.store@gmail.com (where entries arrive).
 */
module.exports = async function (req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const body = typeof req.body === 'string' ? safeJson(req.body) : (req.body || {})
  const brand = clean(body.brand, 40) || 'RegVerify'
  const reg = clean(body.reg, 20)
  const model = clean(body.model, 80)
  const year = clean(body.year, 10)
  const email = clean(body.email, 120)
  const amount = clean(body.amount, 30) || '£49.99'
  const proofName = clean(body.proofName, 120) || 'transaction-proof'
  const proofType = clean(body.proofType, 60)
  const proofBase64 = typeof body.proofBase64 === 'string' ? body.proofBase64 : ''

  if (!reg || !model || !year || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Missing or invalid order details.' })
  }
  if (!proofBase64) return res.status(400).json({ error: 'Please attach your transaction proof.' })
  if (!['image/png', 'image/jpeg', 'image/webp', 'application/pdf'].includes(proofType)) {
    return res.status(400).json({ error: 'Proof must be a PNG, JPG, WebP or PDF file.' })
  }
  const proofBuffer = Buffer.from(proofBase64, 'base64')
  if (proofBuffer.length === 0 || proofBuffer.length > 3 * 1024 * 1024) {
    return res.status(400).json({ error: 'Proof file must be under 3 MB.' })
  }

  const user = String(process.env.GMAIL_USER || '').trim()
  const pass = String(process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '')
  if (!user || !pass) return res.status(503).json({ error: 'Email is not configured yet.' })
  const to = String(process.env.NOTIFY_EMAIL_TO || 'car.check.store@gmail.com').trim()

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass },
  })

  try {
    await transporter.sendMail({
      from: `"${brand} Orders" <${user}>`,
      to,
      replyTo: email,
      subject: `${brand} bank payment proof — ${reg} (${model}, ${year}) ${amount}`,
      text: [
        `${brand} bank-transfer payment proof`,
        '',
        `Registration Number: ${reg}`,
        `Vehicle Model: ${model}`,
        `Model Year: ${year}`,
        `Customer Email: ${email}`,
        `Amount: ${amount} GBP bank transfer`,
        'Non-refundable policy accepted: Yes',
        `Submitted: ${new Date().toLocaleString('en-GB', { timeZone: 'Europe/London' })} (UK time)`,
        '',
        'Verify the transfer in the bank account, then email the report to the customer.',
      ].join('\n'),
      attachments: [{ filename: proofName, content: proofBuffer, contentType: proofType }],
    })
    return res.status(200).json({ ok: true })
  } catch (err) {
    console.error('proof-email send failed', err && err.message)
    return res.status(502).json({ error: 'We could not send your proof. Please try again.' })
  }
}

function clean(value, max) {
  return String(value == null ? '' : value).trim().slice(0, max)
}
function safeJson(text) {
  try { return JSON.parse(text) } catch { return {} }
}
