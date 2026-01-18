module.exports = [
    {
        provider: 'hostinger',
        url: 'https://www.hostinger.in/web-hosting',
        // Selectors for specific reliability (fallback to generic if not found)
        selectors: {
            planCard: '.h-plan-card', // Example class
            name: '.h-plan-name',
            price: '.h-price',
            renewal: '.h-renewal'
        }
    },
    {
        provider: 'godaddy',
        url: 'https://www.godaddy.com/en-in/hosting/web-hosting',
        selectors: {
            planCard: '.plan-card',
            name: '[data-cy="plan-title"]',
            price: '.price-main',
            renewal: '.price-renewal'
        }
    },
    {
        provider: 'bluehost',
        url: 'https://www.bluehost.com/hosting/shared',
        selectors: {
            planCard: '.pricing-card',
            name: 'h3',
            price: '.price',
            renewal: '.term-select'
        }
    },
    {
        provider: 'namecheap',
        url: 'https://www.namecheap.com/hosting/shared-hosting/',
        selectors: {
            planCard: '.nc-plan-card',
            name: '.nc-plan-name',
            price: '.nc-price',
            renewal: '.nc-renewal'
        }
    }
];
