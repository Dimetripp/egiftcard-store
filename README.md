# eGift Card Store 🎁

A modern, fully-functional online eGift card store with Stripe payment integration. Send instant digital gifts to anyone, anywhere!

## Features

✨ **Modern & Responsive Design** - Beautiful UI that works on all devices
💳 **Stripe Integration** - Secure payment processing with all major credit cards
📧 **Email Delivery** - Instant eGift card delivery via email
🎯 **Customizable Amounts** - Pre-set denominations ($25, $50, $100, $250)
💌 **Personal Messages** - Add custom messages to gift cards
📱 **Mobile Optimized** - Perfect user experience on mobile, tablet, and desktop
🔒 **Secure** - PCI-DSS compliant with Stripe Payment Elements

## Quick Start

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Stripe account (free at [stripe.com](https://stripe.com))
- Gmail account (for email delivery)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Dimetripp/egiftcard-store.git
   cd egiftcard-store
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and add your configuration:
   ```
   # Get these from https://dashboard.stripe.com/apikeys
   STRIPE_PUBLIC_KEY=pk_test_YOUR_KEY
   STRIPE_SECRET_KEY=sk_test_YOUR_KEY
   STRIPE_WEBHOOK_SECRET=whsec_YOUR_SECRET
   
   # Gmail app password (enable 2FA and generate app password)
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASSWORD=your-app-specific-password
   
   PORT=3000
   ```

4. **Start the server**
   ```bash
   npm start
   # or for development with auto-reload
   npm run dev
   ```

5. **Open in browser**
   ```
   http://localhost:3000
   ```

## Setup Guide

### 1. Stripe Setup

1. Create a Stripe account at [stripe.com](https://stripe.com)
2. Go to Developers → API Keys
3. Copy your **Publishable Key** (pk_test_...) and **Secret Key** (sk_test_...)
4. Add them to your `.env` file
5. Set up a webhook:
   - Go to Developers → Webhooks
   - Click "Add endpoint"
   - Enter your URL: `https://yourdomain.com/webhook`
   - Select events: `payment_intent.succeeded`, `payment_intent.payment_failed`
   - Copy the Signing Secret and add to `.env`

### 2. Email Setup (Gmail)

1. Enable 2-Factor Authentication on your Google account
2. Go to myaccount.google.com → Security
3. Scroll to "App passwords"
4. Generate an app password for "Mail" → "Windows Computer"
5. Copy the generated password (16 characters)
6. Add it to `.env` as `EMAIL_PASSWORD`

### 3. Update Stripe Key in Frontend

Edit `script.js` and replace:
```javascript
const STRIPE_PUBLISHABLE_KEY = 'pk_test_YOUR_STRIPE_PUBLISHABLE_KEY';
```

With your actual publishable key.

## Project Structure

```
egiftcard-store/
├── index.html           # Main website
├── thank-you.html       # Thank you page after purchase
├── styles.css           # Styling
├── script.js            # Frontend logic
├── server.js            # Express backend
├── package.json         # Dependencies
├── .env.example         # Environment variables template
└── README.md            # This file
```

## How It Works

1. **Customer Selects Gift Card** - Choose from preset amounts
2. **Fills in Details** - Enter recipient and sender information
3. **Secure Payment** - Stripe handles payment securely
4. **Instant Delivery** - Gift card sent via email immediately
5. **Recipient Receives** - Beautiful HTML email with gift card code

## Customization

### Change Gift Card Amounts

Edit the `giftCards` array in `script.js`:

```javascript
const giftCards = [
    {
        id: 'gift-25',
        name: '$25 Gift Card',
        amount: 25,
        description: 'Your description',
        icon: '🎁'
    },
    // Add more...
];
```

### Modify Processing Fee

In `script.js`, update:

```javascript
const PROCESSING_FEE_PERCENTAGE = 0.029; // 2.9%
const PROCESSING_FEE_FIXED = 0.30;      // $0.30
```

### Customize Email Template

Edit the email HTML in `server.js` in the `/send-gift-card` route.

### Change Colors

Edit CSS variables in `styles.css`:

```css
:root {
    --primary-color: #6366f1;
    --secondary-color: #8b5cf6;
    --accent-color: #ec4899;
    /* ... more colors ... */
}
```

## Deployment

### Using Heroku

1. Install Heroku CLI
2. Create app: `heroku create your-app-name`
3. Set environment variables:
   ```bash
   heroku config:set STRIPE_PUBLIC_KEY=pk_test_...
   heroku config:set STRIPE_SECRET_KEY=sk_test_...
   ```
4. Deploy: `git push heroku main`

### Using Vercel + Firebase

Frontend can be deployed to Vercel, backend can use Firebase Functions.

## Security Considerations

✅ **Never commit `.env` file** - Add to `.gitignore`
✅ **Use HTTPS in production** - All payment pages must be secure
✅ **Validate inputs** - Server validates all form data
✅ **Use environment variables** - Never hardcode sensitive keys
✅ **Enable Stripe webhook signature verification**
✅ **Implement rate limiting** - Prevent abuse

## Features to Add

- [ ] Gift card redemption system
- [ ] Admin dashboard for analytics
- [ ] Bulk gift card purchasing
- [ ] Schedule delivery for future dates
- [ ] Multiple payment methods (PayPal, Apple Pay)
- [ ] Customer accounts and history
- [ ] Gift card balance checking
- [ ] Referral program

## License

MIT License - feel free to use and modify as needed.

---

Made with ❤️ for digital gifting