// Hostlytics Real-Time Content Script (Live Production)

let lastScrapeTime = 0;
let debounceTimer = null;
const DEBOUNCE_MS = 1000;

// Currency Map
const CURRENCY_SYMBOLS = {
    '$': 'USD',
    '€': 'EUR',
    '£': 'GBP',
    '₹': 'INR',
    'rs': 'INR',
    'use': 'USD'
};

function normalizePrice(text) {
    if (!text) return null;
    const match = text.match(/[\d,]+\.?\d*/);
    if (!match) return null;
    return parseFloat(match[0].replace(/,/g, ''));
}

function detectCurrency(text) {
    const lower = text.toLowerCase();
    for (const [sym, code] of Object.entries(CURRENCY_SYMBOLS)) {
        if (lower.includes(sym)) return code;
    }
    // Fallback based on TLD
    if (window.location.hostname.endsWith('.in')) return 'INR';
    if (window.location.hostname.endsWith('.uk')) return 'GBP';
    if (window.location.hostname.endsWith('.eu')) return 'EUR';
    return 'USD';
}

function isVisible(elem) {
    if (!elem) return false;
    return !!(elem.offsetWidth || elem.offsetHeight || elem.getClientRects().length);
}

// Universal Scanner
function scanPageForPrice() {
    // 1. Provider Specific Hints (to narrow down area)
    const host = window.location.hostname;
    let candidates = [];

    // Configurable Selectors (Robust)
    const selectors = [
        '[class*="price"]',
        '[id*="price"]',
        '.amount',
        '.total',
        'h1', 'h2', 'h3',
        '[data-price]',
        // Specifics
        '.h-price-amount', // Hostinger
        '.text-price', // GoDaddy
        '.price', // Namecheap
        '.plan-price'
    ];

    candidates = document.querySelectorAll(selectors.join(','));

    let bestPrice = Infinity;
    let bestCurrency = 'USD';
    let found = false;

    candidates.forEach(el => {
        if (!isVisible(el)) return;
        const text = el.innerText.trim();
        if (text.length > 30) return; // Optimize

        const val = normalizePrice(text);
        if (val && val > 0 && val < 500) { // Hosting usually < 500/mo
            // Logic to find lowest valid price on page
            if (val < bestPrice) {
                bestPrice = val;
                bestCurrency = detectCurrency(text);
                found = true;
            }
        }
    });

    if (found) {
        return {
            price: bestPrice,
            currency: bestCurrency,
            plan: document.title.split(/[-|]/)[0].trim()
        };
    }
    return null;
}

function executeScrape() {
    const data = scanPageForPrice();
    if (data) {
        const payload = {
            provider: window.location.hostname.replace('www.', '').split('.')[0],
            url: window.location.href,
            name: data.plan || 'Standard Plan',
            currentPrice: data.price,
            currency: data.currency,
            type: window.location.href.includes('domain') ? 'domain' : 'hosting',
            timestamp: new Date().toISOString()
        };

        // Report to Extension
        chrome.runtime.sendMessage({
            action: "ASYNC_SCRAPE_SUCCESS",
            data: payload
        });
        console.log('[Hostlytics] Scraped:', payload);
    }
}

// Observer for SPA/Dynamic Changes
const observer = new MutationObserver((mutations) => {
    // Debounce
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(executeScrape, DEBOUNCE_MS);
});

// Start
if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true });
    // Initial Run
    setTimeout(executeScrape, 1500);
} else {
    window.addEventListener('load', () => {
        observer.observe(document.body, { childList: true, subtree: true });
        setTimeout(executeScrape, 1500);
    });
}

// Request Listener
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "SCRAPE_PRICE") {
        const data = scanPageForPrice();
        if (data) {
            sendResponse({ success: true, data: { ...data, provider: window.location.hostname } });
        } else {
            sendResponse({ success: false });
        }
    }
});
