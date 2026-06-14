// Stripe initialization
let stripe;
let elements;
let cardAmount = 0;

// Gift card options
const giftCards = [
    {
        id: 'gift-25',
        name: '$25 Gift Card',
        amount: 25,
        description: 'Perfect for a small token of appreciation',
        icon: '🎁'
    },
    {
        id: 'gift-50',
        name: '$50 Gift Card',
        amount: 50,
        description: 'Great for a thoughtful gift',
        icon: '🎉'
    },
    {
        id: 'gift-100',
        name: '$100 Gift Card',
        amount: 100,
        description: 'Premium gift for special occasions',
        icon: '⭐'
    },
    {
        id: 'gift-250',
        name: '$250 Gift Card',
        amount: 250,
        description: 'Generous gift for VIP recipients',
        icon: '💎'
    }
];

// Processing fee percentage (2.9% + $0.30)
const PROCESSING_FEE_PERCENTAGE = 0.029;
const PROCESSING_FEE_FIXED = 0.30;

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    initializeStripe();
    displayGiftCards();
    setupModal();
});

// Initialize Stripe
async function initializeStripe() {
    // Replace with your Stripe publishable key
    const STRIPE_PUBLISHABLE_KEY = 'pk_test_YOUR_STRIPE_PUBLISHABLE_KEY';
    
    stripe = Stripe(STRIPE_PUBLISHABLE_KEY);
}

// Display gift card options
function displayGiftCards() {
    const cardsGrid = document.querySelector('.cards-grid');
    cardsGrid.innerHTML = '';

    giftCards.forEach(card => {
        const cardElement = document.createElement('div');
        cardElement.className = 'card-item';
        cardElement.innerHTML = `
            <div class="card-icon">${card.icon}</div>
            <h3>${card.name}</h3>
            <div class="card-amount">$${card.amount}</div>
            <p class="card-description">${card.description}</p>
            <button class="select-button" onclick="selectCard(${card.amount})">
                Select This Card
            </button>
        `;
        cardsGrid.appendChild(cardElement);
    });
}

// Select a gift card and open checkout
async function selectCard(amount) {
    cardAmount = amount;
    const modal = document.getElementById('checkout-modal');
    modal.style.display = 'block';
    
    // Update order summary
    updateOrderSummary();
    
    // Initialize Stripe Payment Element
    await initializePaymentElement();
}

// Initialize Stripe Payment Element
async function initializePaymentElement() {
    if (!stripe) {
        console.error('Stripe not initialized');
        return;
    }

    const total = calculateTotal();

    try {
        // Create Payment Intent on your backend
        const response = await fetch('/create-payment-intent', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                amount: Math.round(total * 100), // Amount in cents
            }),
        });

        const data = await response.json();

        if (data.error) {
            showPaymentMessage('Error: ' + data.error);
            return;
        }

        // Mount Payment Element
        const options = {
            clientSecret: data.clientSecret,
            appearance: {
                theme: 'stripe',
                variables: {
                    colorPrimary: '#6366f1',
                    colorText: '#1f2937',
                    fontFamily: 'Segoe UI, sans-serif',
                    fontSizeBase: '16px',
                }
            }
        };

        if (elements) {
            elements.unmount();
        }

        elements = stripe.elements(options);
        const paymentElement = elements.create('payment');
        paymentElement.mount('#payment-element');

    } catch (error) {
        console.error('Error initializing payment element:', error);
        showPaymentMessage('Error initializing payment. Please try again.');
    }
}

// Update order summary
function updateOrderSummary() {
    const fee = calculateFee(cardAmount);
    const total = calculateTotal();

    document.getElementById('summary-amount').textContent = `$${cardAmount.toFixed(2)}`;
    document.getElementById('summary-fee').textContent = `$${fee.toFixed(2)}`;
    document.getElementById('summary-total').textContent = `$${total.toFixed(2)}`;
}

// Calculate processing fee
function calculateFee(amount) {
    return (amount * PROCESSING_FEE_PERCENTAGE) + PROCESSING_FEE_FIXED;
}

// Calculate total
function calculateTotal() {
    return cardAmount + calculateFee(cardAmount);
}

// Setup modal functionality
function setupModal() {
    const modal = document.getElementById('checkout-modal');
    const closeBtn = document.querySelector('.close');

    closeBtn.onclick = () => {
        modal.style.display = 'none';
    };

    window.onclick = (event) => {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    };

    // Handle form submission
    document.getElementById('checkout-form').addEventListener('submit', handleFormSubmit);
}

// Handle form submission
async function handleFormSubmit(e) {
    e.preventDefault();

    const submitButton = document.getElementById('submit-button');
    submitButton.disabled = true;
    submitButton.textContent = 'Processing...';

    try {
        // Get form data
        const formData = {
            recipientName: document.getElementById('recipient-name').value,
            recipientEmail: document.getElementById('recipient-email').value,
            senderName: document.getElementById('sender-name').value,
            senderEmail: document.getElementById('sender-email').value,
            message: document.getElementById('message').value,
            amount: cardAmount,
            total: calculateTotal(),
        };

        // Confirm payment with Stripe
        const { error, paymentIntent } = await stripe.confirmPayment({
            elements,
            confirmParams: {
                return_url: `${window.location.origin}/thank-you.html`,
                payment_method_data: {
                    billing_details: {
                        name: formData.senderName,
                        email: formData.senderEmail,
                    }
                }
            },
            redirect: 'if_required',
        });

        if (error) {
            showPaymentMessage(error.message);
            submitButton.disabled = false;
            submitButton.textContent = 'Complete Purchase';
        } else if (paymentIntent && paymentIntent.status === 'succeeded') {
            // Payment successful - send gift card to recipient
            await sendGiftCard(formData, paymentIntent.id);
            showSuccessMessage();
            document.getElementById('checkout-form').reset();
            setTimeout(() => {
                document.getElementById('checkout-modal').style.display = 'none';
            }, 2000);
        }
    } catch (error) {
        console.error('Payment error:', error);
        showPaymentMessage('An error occurred. Please try again.');
        submitButton.disabled = false;
        submitButton.textContent = 'Complete Purchase';
    }
}

// Send gift card to recipient
async function sendGiftCard(formData, paymentIntentId) {
    try {
        const response = await fetch('/send-gift-card', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                ...formData,
                paymentIntentId,
                giftCardCode: generateGiftCardCode(),
            }),
        });

        if (!response.ok) {
            throw new Error('Failed to send gift card');
        }

        return await response.json();
    } catch (error) {
        console.error('Error sending gift card:', error);
        throw error;
    }
}

// Generate unique gift card code
function generateGiftCardCode() {
    const prefix = 'EGC';
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `${prefix}-${timestamp}-${random}`;
}

// Show payment message
function showPaymentMessage(message) {
    const messageDiv = document.getElementById('payment-message');
    messageDiv.textContent = message;
    messageDiv.classList.remove('hidden');
}

// Show success message
function showSuccessMessage() {
    const messageDiv = document.getElementById('payment-message');
    messageDiv.textContent = '✓ Payment successful! Your gift card is being sent...';
    messageDiv.classList.remove('hidden');
    messageDiv.classList.add('success-message');
}