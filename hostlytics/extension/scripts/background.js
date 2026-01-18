// Hostlytics Background Service Worker

const API_URL = 'http://localhost:5000'; // Local backend

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'GET_PRICE_DATA') {
        handlePriceCheck(request.tabId).then(sendResponse);
        return true; // Keep channel open for async response
    }
});

async function handlePriceCheck(tabId) {
    try {
        // 1. Try to scrape data from the active tab
        // We need to ensure content script is injected if not already?
        // MV3 content scripts defined in manifest are auto-injected on match.
        // However, if we are on a dummy page or error, it might fail.

        let scrapeResult = { success: false };

        try {
            scrapeResult = await sendMessageToTab(tabId, { action: 'SCRAPE_PRICE' });
        } catch (e) {
            console.log('Content script not reachable or error:', e);
        }

        if (scrapeResult && scrapeResult.success) {
            console.log('Price detected:', scrapeResult.data);

            // 2. Save/Log to Backend
            try {
                await fetch(`${API_URL}/prices`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(scrapeResult.data)
                });
            } catch (err) {
                console.error('Backend save failed', err);
            }

            // 3. Get Recommendation/History from Backend
            const rec = await fetchRecommendation(scrapeResult.data.url);

            return {
                status: 'success',
                source: 'real',
                data: { ...scrapeResult.data, ...rec }
            };

        } else {
            console.log('Scrape failed or no price. Falling back to dummy data.');

            // 4. Fallback: Ask Backend for Dummy Data
            // We need the URL to mock appropriately
            let tabUrl = '';
            try {
                const tab = await chrome.tabs.get(tabId);
                tabUrl = tab.url;
            } catch (e) { }

            const dummyResponse = await fetchRecommendation(tabUrl);

            if (dummyResponse && dummyResponse.found) {
                return {
                    status: 'success',
                    source: 'dummy',
                    data: dummyResponse.data
                };
            } else {
                return { status: 'error', message: 'No data available' };
            }
        }

    } catch (error) {
        console.error('Background error:', error);
        return { status: 'error', message: error.toString() };
    }
}

function sendMessageToTab(tabId, message) {
    return new Promise((resolve, reject) => {
        chrome.tabs.sendMessage(tabId, message, (response) => {
            if (chrome.runtime.lastError) {
                reject(chrome.runtime.lastError);
            } else {
                resolve(response);
            }
        });
    });
}

async function fetchRecommendation(url) {
    try {
        const res = await fetch(`${API_URL}/recommendation?url=${encodeURIComponent(url)}`);
        const json = await res.json();
        return json; // Expecting { found: bool, data: ... }
    } catch (e) {
        console.error('API fetch error:', e);
        return { found: false };
    }
}
