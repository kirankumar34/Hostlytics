document.addEventListener('DOMContentLoaded', async () => {
    // UI Elements
    const views = {
        loading: document.getElementById('loading-state'),
        data: document.getElementById('data-state'),
        error: document.getElementById('error-state'),
    };

    const els = {
        contextBanner: document.getElementById('context-banner'),
        currentProvider: document.getElementById('current-provider'),
        bestProvider: document.getElementById('best-provider'),
        bestPrice: document.getElementById('best-price'),
        bestPlan: document.getElementById('best-plan'),
        bestLink: document.getElementById('best-link'),
        marketList: document.getElementById('market-list'),
        statusBadge: document.getElementById('status-badge')
    };

    // Helper: Identify Provider from URL
    function getProviderName(url) {
        if (!url) return null;
        if (url.includes('hostinger')) return 'hostinger';
        if (url.includes('godaddy')) return 'godaddy';
        if (url.includes('namecheap')) return 'namecheap';
        if (url.includes('bluehost')) return 'bluehost';
        if (url.includes('wix')) return 'wix';
        if (url.includes('wordpress')) return 'wordpress';
        return null;
    }

    try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        const currentProvider = getProviderName(tab?.url);

        els.statusBadge.textContent = 'Syncing...';

        // FETCH FROM BACKEND (Single Source of Truth)
        const res = await fetch('http://localhost:5000/market-prices');
        const data = await res.json();

        if (data.success) {
            renderMarketData(data, currentProvider, els, views);
            els.statusBadge.textContent = 'Live';
            els.statusBadge.style.background = '#d1fae5'; // Green
            els.statusBadge.style.color = '#065f46';
        } else {
            throw new Error('API Error');
        }

    } catch (e) {
        showError("Backend unavailable. Is Hostlytics running?", views);
        els.statusBadge.textContent = 'Offline';
    }

    // --- Toolbar Handlers ---

    // Export CSV
    document.getElementById('export-btn').addEventListener('click', async () => {
        try {
            const res = await fetch('http://localhost:5000/export');
            if (res.status === 200) {
                const blob = await res.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.style.display = 'none';
                a.href = url;
                a.download = 'hostlytics_prices.csv';
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                showToast('Exporting...');
            } else {
                showToast('Export failed.', true);
            }
        } catch (e) {
            showToast('Network error.', true);
        }
    });

    // Alert Toggle
    const alertForm = document.getElementById('alert-form');
    document.getElementById('alert-toggle-btn').addEventListener('click', () => {
        alertForm.classList.toggle('hidden');
    });

    document.getElementById('cancel-alert-btn').addEventListener('click', () => {
        alertForm.classList.add('hidden');
    });

    // Save Alert
    document.getElementById('save-alert-btn').addEventListener('click', async () => {
        const email = document.getElementById('alert-email').value;
        const price = document.getElementById('alert-price').value;

        if (!email || !price) {
            showToast('Fill all fields', true);
            return;
        }

        try {
            await fetch('http://localhost:5000/alerts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, targetPrice: price, productId: 'GLOBAL_WATCH' })
            });
            showToast('Alert Active ✅');
            alertForm.classList.add('hidden');
        } catch (e) {
            showToast('Offline Mode', true);
        }
    });

    document.getElementById('retry-btn').addEventListener('click', () => window.location.reload());
    document.getElementById('dashboard-link').addEventListener('click', () => {
        chrome.tabs.create({ url: 'http://localhost:3000/dashboard' });
    });
});

// --- Helpers ---

function showToast(msg, isError = false) {
    const btn = document.getElementById('export-btn');
    const originalText = btn.textContent;
    btn.textContent = msg;
    btn.style.color = isError ? 'red' : '#10b981';
    setTimeout(() => {
        btn.textContent = originalText;
        btn.style.color = '';
    }, 2000);
}

function showError(msg, views) {
    views.loading.classList.add('hidden');
    views.data.classList.add('hidden');
    views.error.classList.remove('hidden');
    document.querySelector('#error-state p').textContent = msg;
}

function createSparkline(data) {
    if (!data || data.length < 2) return '';
    const width = 50;
    const height = 20;
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;

    const points = data.map((val, i) => {
        const x = (i / (data.length - 1)) * width;
        const y = height - ((val - min) / range) * height;
        return `${x},${y}`;
    }).join(' ');

    return `
        <svg class="sparkline-svg" viewBox="0 0 ${width} ${height}">
            <polyline points="${points}" class="sparkline-polyline" />
        </svg>
    `;
}

function renderMarketData(data, currentProvider, els, views) {
    views.loading.classList.add('hidden');
    views.error.classList.add('hidden');
    views.data.classList.remove('hidden');

    // Context Banner
    if (currentProvider) {
        els.contextBanner.classList.remove('hidden');
        els.currentProvider.textContent = currentProvider.charAt(0).toUpperCase() + currentProvider.slice(1);
    } else {
        els.contextBanner.classList.add('hidden');
    }

    // Best Deal
    if (data.bestDeal) {
        els.bestProvider.textContent = data.bestDeal.provider.toUpperCase();
        els.bestPrice.textContent = data.bestDeal.price.toFixed(2);
        els.bestPlan.textContent = data.bestDeal.name;
        els.bestLink.href = data.bestDeal.url;
    }

    // Market List
    els.marketList.innerHTML = '';

    // Sort providers
    const providers = Object.keys(data.providers).sort((a, b) => {
        if (a === currentProvider) return -1;
        if (b === currentProvider) return 1;
        return a.localeCompare(b);
    });

    providers.forEach(pName => {
        const plans = data.providers[pName];
        const isCurrent = pName === currentProvider;

        const item = document.createElement('div');
        item.className = `market-item ${isCurrent ? 'highlight' : ''}`;

        const plansHtml = plans.slice(0, 3).map(p => `
            <div class="plan-row">
                <div style="display:flex; align-items:center;">
                    <span class="plan-name">${p.name}</span>
                    ${p.renewalRisk === 'HIGH' ? '<span title="High Renewal Cost" style="color:red; cursor:help; margin-left:4px">⚠️</span>' : ''}
                    ${createSparkline(p.sparkline)}
                </div>
                <div class="plan-price-box">
                    <span class="p-price">₹${p.price.toFixed(0)}</span>
                    ${p.renewal ? `<span class="p-renew" title="Renewal">(${p.renewal})</span>` : ''}
                </div>
            </div>
        `).join('');

        item.innerHTML = `
            <div class="provider-header">
                <span class="p-name">${pName.toUpperCase()}</span>
                ${isCurrent ? '<span class="current-tag">CURRENT</span>' : ''}
            </div>
            <div class="plan-list">
                ${plansHtml}
            </div>
        `;
        els.marketList.appendChild(item);
    });
}
