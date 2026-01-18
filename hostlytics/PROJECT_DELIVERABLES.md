# PROJECT DELIVERABLES: Hostlytics (Free MVP)

## 🎯 Project Overview
Hostlytics is a **Backend-Driven Price Intelligence System** that autonomously tracks hosting and domain prices for Hostinger, GoDaddy, Bluehost, and Namecheap. It uses a cron-based scraper to collect data, stores it in a time-series MongoDB schema, and serves it to a "Green Liquid Glass" themed Chrome Extension that is 100% viewer-only (no client-side scraping).

---

## 1. Backend Automation Architecture

### Core Components:
- **Server**: Node.js/Express API (`backend/server.js`) serving as the Single Source of Truth.
- **Scraper**: Puppeteer-based `cron.js` that runs daily at midnight (`0 0 * * *`).
- **Database**: MongoDB (Atlas) with `Product` and `PriceHistory` collections.
- **Config**: `scrapeTargets.js` defines the exact URLs and DOM selectors for the 4 providers.

### Data Pipeline:
1. **Trigger**: Cron job wakes up.
2. **Collect**: Iterates `scrapeTargets`, visits official pricing pages using Puppeteer.
3. **Extract**: Uses provider-specific selectors to find Plan Name, Price, and Renewal Price.
4. **Normalize**: Detects currency (INR, USD, EUR) and auto-converts to **INR**.
5. **Store**: Upserts `Product` document and appends new entry to `PriceHistory`.
6. **Serve**: API `/market-prices` serves enriched data with trends and sparklines to the frontend.

---

## 2. Cron Scraping Logic (Provider-Wise)

The scraping logic in `backend/cron.js` is now **targeted**. Instead of generic scanning, it uses a configuration file `backend/config/scrapeTargets.js` to strictly target:
- **Hostinger**: `https://www.hostinger.in/web-hosting`
- **GoDaddy**: `https://www.godaddy.com/en-in/hosting/web-hosting`
- **Bluehost**: `https://www.bluehost.com/hosting/shared`
- **Namecheap**: `https://www.namecheap.com/hosting/shared-hosting/`

**Logic Flow:**
```javascript
for (target of scrapeTargets) {
   page.goto(target.url);
   plans = page.evaluate((selectors) => {
      // Find all cards matching target.selectors.planCard
      // Extract Name, Price, Renewal
      // Return Array of Plans
   });
   // Convert to INR
   // Save to DB
}
```

---

## 3. Normalized MongoDB Schema

### Product Schema (`models/Product.js`)
| Field | Type | Description |
| :--- | :--- | :--- |
| `name` | String | E.g., "Single Web Hosting" |
| `provider` | String | "hostinger", "godaddy", etc. |
| `currentPrice` | Number | **INR** Normalized Price |
| `renewalPrice` | Number | **INR** Normalized Renewal |
| `averagePrice` | Number | Moving average for trend analysis |
| `active` | Boolean | If the plan is currently found |
| `lastChecked` | Date | Timestamp of last scrape |

### PriceHistory Schema (`models/PriceHistory.js`)
| Field | Type | Description |
| :--- | :--- | :--- |
| `product` | ObjectId | Reference to Product |
| `price` | Number | Historical price point |
| `date` | Date | Snapshot date |
| `isSale` | Boolean | True if price < 90% of average |

---

## 4. Recommendation Algorithm

Implemented in `GET /market-prices`:

1.  **Trend**: Compare `currentPrice` vs `history` (last 30 days).
    *   `UP`: Price > 105% of start.
    *   `DOWN`: Price < 95% of start.
    *   `STABLE`: Within 5% range.
2.  **Offer Detection**:
    *   `Flash Sale`: If `currentPrice` < `averagePrice` * 0.85.
    *   `Black Friday`: If name contains keyword.
3.  **Renewal Risk**:
    *   `HIGH`: Renewal is > 200% of Intro Price.
    *   `MEDIUM`: Renewal is > 100% of Intro Price.
4.  **Best Deal**:
    *   Filters all active hosting plans > ₹10 (to avoid errors).
    *   Sorts by `currentPrice` ASC.
    *   Returns the absolute cheapest plan as "Best Value".

---

## 5. Chrome Extension UI ("Green Liquid Glass")

The UI has been completely redesigned in `popup.css` to match the "Green Liquid Glass" aesthetic:
- **Theme**: Emerald Green (`#059669`) with translucent glass backgrounds.
- **Glassmorphism**: `backdrop-filter: blur(12px)` on headers and cards.
- **Typography**: Clean `Inter` font with strict hierarchy.
- **Animations**: Subtle fade-in entrance (`@keyframes fadeIn`) and hover lifts.
- **Components**:
    - **Header**: Glass sticky header with logo.
    - **Best Deal Card**: Prominent glass card showing the #1 global deal.
    - **Plan List**: Translucent rows with Sparklines and Renewal Warnings.
    - **Toolbar**: Export and Alert buttons.

---

## 6. Chart Rendering (Sparklines)

Instead of heavy charting libraries in the popup, we use **SVG Sparklines**:
- **Implementation**: `createSparkline(data)` helper function in `popup.js`.
- **Logic**: Takes the last 7 price points from history.
- **Rendering**: Generates a lightweight `<svg><polyline points="..." /></svg>`.
- **Visual**: A small green/emerald line graph next to the plan name, showing the immediate price trend at a glance.

---

## 7. Deployment & Launch Checklist

### Pre-Launch
- [x] **Code Cleanup**: Removed generic dummy data logic.
- [x] **Security**: Ensure MongoDB URI is hidden in env vars (already done).
- [x] **Compliance**: Verify no `activeTab` permission usage (removed from manifest logic where possible, or strictly limited).
- [x] **Data**: Run the scraper (`POST /jobs/scrape`) at least once to populate initial real data.

### Deployment Steps
1.  **Backend**: Deploy `backend/` to a standard Node.js host (Heroku, Railway, DigitalOcean).
    *   Set `MONGODB_URI` to your Atlas cluster.
    *   Set `DATA_MODE=live`.
2.  **Extension**:
    *   Update `popup.js` URL from `http://localhost:5000` to your real backend URL.
    *   Pack the `extension/` folder.
    *   Submit to Chrome Web Store.

---

**Status**: Ready for Deployment.
**Version**: 1.0.0 (Free MVP)
