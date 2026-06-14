const express = require('express');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const nodemailer = require('nodemailer');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.static(path.join(__dirname)));
app.use(express.json());

// Store for gift cards (in production, use a database)
const giftCards = new Map();

// Configure email service (Gmail)
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
    }
});

// Verify email configuration
transporter.verify((error, success) => {
    if (error) {
        console.log('Email configuration error:', error);
    } else {
        console.log('✓ Email service ready');
    }
});

// Root route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/thank-you.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'thank-you.html'));
});

// Create Payment Intent
app.post('/create-payment-intent', async (req, res) => {
    try {
        const { amount } = req.body;

        if (!amount || amount <= 0) {
            return res.status(400).json({ error: 'Invalid amount' });
        }

        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(amount), // Amount in cents
            currency: 'usd',
            automatic_payment_methods: {
                enabled: true,
            },
        });

        res.json({
            clientSecret: paymentIntent.client_secret,
        });
    } catch (error) {
        console.error('Payment Intent Error:', error);
        res.status(400).json({ error: error.message });
    }
});

// Send Gift Card Email
app.post('/send-gift-card', async (req, res) => {
    try {
        const {
            recipientName,
            recipientEmail,
            senderName,
            senderEmail,
            message,
            amount,
            giftCardCode,
            paymentIntentId,
        } = req.body;

        // Validate input
        if (!recipientEmail || !senderEmail || !amount) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        // Verify payment with Stripe
        const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
        
        if (paymentIntent.status !== 'succeeded') {
            return res.status(400).json({ error: 'Payment not confirmed' });
        }

        // Store gift card in memory (replace with database in production)
        giftCards.set(giftCardCode, {
            amount: amount,
            recipientEmail: recipientEmail,
            senderEmail: senderEmail,
            senderName: senderName,
            used: false,
            createdAt: new Date(),
            expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year
        });

        // Create gift card email HTML
        const emailHTML = `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { font-family: Arial, sans-serif; color: #333; line-height: 1.6; }
                    .container { max-width: 600px; margin: 0 auto; }
                    .header { background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; padding: 2rem; text-align: center; border-radius: 8px 8px 0 0; }
                    .content { padding: 2rem; background: #f9fafb; border-radius: 0 0 8px 8px; }
                    .gift-card { background: white; border-radius: 12px; padding: 2rem; margin: 1.5rem 0; box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1); border: 2px solid #6366f1; }
                    .gift-card-code { 
                        background: #6366f1; 
                        color: white; 
                        padding: 1.5rem; 
                        border-radius: 8px; 
                        text-align: center; 
                        margin: 1rem 0;
                        font-size: 1.3rem;
                        font-weight: bold;
                        font-family: monospace;
                        letter-spacing: 2px;
                    }
                    .amount { font-size: 2.5rem; font-weight: bold; color: #ec4899; margin: 1rem 0; }
                    .message { background: white; padding: 1rem; border-left: 4px solid #6366f1; margin: 1.5rem 0; font-style: italic; color: #555; }
                    .footer { text-align: center; padding: 1rem; color: #6b7280; font-size: 0.9rem; margin-top: 1rem; }
                    h2 { color: #6366f1; }
                    ol { color: #555; }
                    li { margin: 0.5rem 0; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>🎁 You've Received a Gift Card!</h1>
                    </div>
                    <div class="content">
                        <p>Hello <strong>${recipientName}</strong>,</p>
                        <p><strong>${senderName}</strong> has sent you a digital gift card! 🎉</p>
                        
                        ${message ? `<div class="message">&quot;${message}&quot;</div>` : ''}
                        
                        <div class="gift-card">
                            <h2 style="text-align: center; margin-top: 0;">Your Gift Card</h2>
                            <div class="amount">$${amount}</div>
                            <p style="text-align: center; color: #6b7280; margin: 1rem 0;">Gift Card Code:</p>
                            <div class="gift-card-code">${giftCardCode}</div>
                            <p style="text-align: center; color: #6b7280; font-size: 0.9rem; margin-top: 1rem;">
                                ✓ This gift card is valid for one year from the date of purchase.
                            </p>
                        </div>
                        
                        <h3 style="color: #1f2937; margin-top: 2rem;">How to Use Your Gift Card:</h3>
                        <ol>
                            <li>Visit our website</li>
                            <li>Click &quot;Redeem Gift Card&quot;</li>
                            <li>Enter the code above</li>
                            <li>Use your credit towards any purchase</li>
                        </ol>
                        
                        <p style="text-align: center; margin-top: 2rem;">
                            <a href="https://egiftcards.com" style="background-color: #6366f1; color: white; padding: 0.8rem 1.5rem; text-decoration: none; border-radius: 6px; display: inline-block;">Visit Our Store</a>
                        </p>
                    </div>
                    <div class="footer">
                        <p>&copy; 2024 eGiftCards. All rights reserved.</p>
                        <p>Questions? Contact us at support@egiftcards.com</p>
                    </div>
                </div>
            </body>
            </html>
        `;

        // Send email to recipient
        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: recipientEmail,
            subject: `🎁 You received a $${amount} gift card from ${senderName}!`,
            html: emailHTML,
        });

        // Send confirmation email to sender
        const confirmationHTML = `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { font-family: Arial, sans-serif; color: #333; line-height: 1.6; }
                    .container { max-width: 600px; margin: 0 auto; }
                    .header { background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; padding: 2rem; text-align: center; border-radius: 8px 8px 0 0; }
                    .content { padding: 2rem; background: #f9fafb; border-radius: 0 0 8px 8px; }
                    .info-box { background: white; padding: 1.5rem; border-radius: 8px; margin: 1rem 0; border-left: 4px solid #10b981; }
                    .info-item { display: flex; justify-content: space-between; margin: 0.5rem 0; }
                    .footer { text-align: center; padding: 1rem; color: #6b7280; font-size: 0.9rem; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>✓ Gift Card Sent Successfully</h1>
                    </div>
                    <div class="content">
                        <p>Hi <strong>${senderName}</strong>,</p>
                        <p>Your gift card has been successfully sent to <strong>${recipientEmail}</strong>! 🎉</p>
                        
                        <div class="info-box">
                            <h3 style="margin-top: 0; color: #10b981;">Order Details:</h3>
                            <div class="info-item">
                                <span>Gift Card Amount:</span>
                                <strong>$${amount}</strong>
                            </div>
                            <div class="info-item">
                                <span>Recipient:</span>
                                <strong>${recipientName}</strong>
                            </div>
                            <div class="info-item">
                                <span>Recipient Email:</span>
                                <strong>${recipientEmail}</strong>
                            </div>
                            <div class="info-item">
                                <span>Transaction ID:</span>
                                <strong>${paymentIntentId}</strong>
                            </div>
                            <div class="info-item">
                                <span>Gift Card Code:</span>
                                <strong>${giftCardCode}</strong>
                            </div>
                        </div>
                        
                        <p>The recipient should receive the gift card in their inbox shortly. If they don't see it, please ask them to check their spam folder.</p>
                        
                        <p>Thank you for using <strong>eGiftCards</strong>! 🎁</p>
                    </div>
                    <div class="footer">
                        <p>&copy; 2024 eGiftCards. All rights reserved.</p>
                    </div>
                </div>
            </body>
            </html>
        `;

        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: senderEmail,
            subject: '✓ Your gift card has been sent!',
            html: confirmationHTML,
        });

        console.log(`✓ Gift card sent: ${giftCardCode} to ${recipientEmail}`);

        res.json({
            success: true,
            message: 'Gift card sent successfully',
            giftCardCode: giftCardCode,
        });

    } catch (error) {
        console.error('Error sending gift card:', error);
        res.status(400).json({ error: error.message });
    }
});

// Check gift card balance
app.post('/check-balance', async (req, res) => {
    try {
        const { giftCardCode } = req.body;

        if (!giftCardCode) {
            return res.status(400).json({ error: 'Gift card code required' });
        }

        const card = giftCards.get(giftCardCode);

        if (!card) {
            return res.status(404).json({ error: 'Gift card not found' });
        }

        if (card.used) {
            return res.json({
                balance: 0,
                status: 'redeemed',
                message: 'This gift card has been redeemed'
            });
        }

        const now = new Date();
        if (now > card.expiresAt) {
            return res.json({
                balance: 0,
                status: 'expired',
                message: 'This gift card has expired'
            });
        }

        res.json({
            balance: card.amount,
            status: 'active',
            expiresAt: card.expiresAt,
            message: 'Gift card is active'
        });

    } catch (error) {
        console.error('Balance check error:', error);
        res.status(500).json({ error: 'Error checking balance' });
    }
});

// Redeem gift card
app.post('/redeem-gift-card', async (req, res) => {
    try {
        const { giftCardCode, amount } = req.body;

        if (!giftCardCode) {
            return res.status(400).json({ error: 'Gift card code required' });
        }

        const card = giftCards.get(giftCardCode);

        if (!card) {
            return res.status(404).json({ error: 'Gift card not found' });
        }

        if (card.used) {
            return res.status(400).json({ error: 'Gift card has already been redeemed' });
        }

        if (amount > card.amount) {
            return res.status(400).json({ error: 'Insufficient balance on gift card' });
        }

        // Update the card
        card.amount -= amount;
        if (card.amount <= 0) {
            card.used = true;
        }

        res.json({
            success: true,
            remainingBalance: card.amount,
            message: 'Gift card redeemed successfully'
        });

    } catch (error) {
        console.error('Redemption error:', error);
        res.status(500).json({ error: 'Error redeeming gift card' });
    }
});

// Webhook to handle Stripe events
app.post('/webhook', express.raw({type: 'application/json'}), (req, res) => {
    const sig = req.headers['stripe-signature'];

    try {
        const event = stripe.webhooks.constructEvent(
            req.body,
            sig,
            process.env.STRIPE_WEBHOOK_SECRET
        );

        // Handle the event
        switch (event.type) {
            case 'payment_intent.succeeded':
                console.log('✓ Payment succeeded:', event.data.object.id);
                break;
            case 'payment_intent.payment_failed':
                console.log('✗ Payment failed:', event.data.object.id);
                break;
            default:
                console.log(`Unhandled event type ${event.type}`);
        }

        res.json({received: true});
    } catch (error) {
        console.error('Webhook error:', error);
        res.status(400).send(`Webhook Error: ${error.message}`);
    }
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'online',
        service: 'eGiftCards',
        timestamp: new Date(),
        environment: process.env.NODE_ENV || 'development'
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
});

// Start server
app.listen(PORT, () => {
    console.log(`\n╔════════════════════════════════════════╗`);
    console.log(`║     🎁 eGiftCards Store Online 🎁      ║`);
    console.log(`╚════════════════════════════════════════╝\n`);
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📧 Email service: ${process.env.EMAIL_USER ? '✓ Configured' : '✗ Not configured'}`);
    console.log(`💳 Stripe: ${process.env.STRIPE_SECRET_KEY ? '✓ Configured' : '✗ Not configured'}`);
    console.log(`\n⚠️  Don't forget to set your environment variables in .env file!\n`);
});

module.exports = app;
