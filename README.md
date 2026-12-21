# SOGI-Shield

A privacy-first, zero-touch, open-source web application dedicated to global LGBTQ+ / non-binary human rights reporting, documentation, and institutional accountability.

**Current Version:** `1.2.10` · **Live App:** [sogi-shield.vercel.app](https://sogi-shield.vercel.app)

## 🛡️ Core Features

- **Zero-Touch Automated Classification**: No manual moderation. Reports are automatically classified into:
  - `PUBLIC_VERIFIED` — Valid corroborating evidence links provided.
  - `HEATMAP_AGGREGATED` — No public evidence links; coarsened into regional density heatmaps to protect safety.
  - `ACTION_IGNORED` — Reported to official authorities with institutional inaction flagged.
- **Anonymous Reporting & Case Tracking**: No accounts, passwords, emails, or IP logging. Every submission generates a secret tracking code (`SOGI-YYYY-XXXXXXXX`) stored separately in `report_secrets`.
- **Edit Existing Reports with Tracking-Code 2FA**: Report submitters can update incident details (`country`, `region`, `category`, `facilityName`, `summary`, `evidenceLinks`, `reportedToAuthorities`, `authorityDetails`) **and** change the case status between all 3 types in a single edit via `POST /api/edit-report`, verified by re-entering the randomly generated tracking code.
- **Selective Hybrid Compression (`c_data`)**: Heavy narratives, evidence links, and authority notes are compressed in-browser with `CompressionStream('gzip')` before leaving the device, while only non-identifying map/query metadata remains plaintext.
- **Encrypted Local Storage & Strictly Necessary Security Storage**: Zero marketing or tracking cookies. Local/mock report caches in `localStorage` are encrypted at rest with the Web Crypto API (`AES-GCM`). Only strictly necessary security storage/cookies (such as Cloudflare Turnstile anti-bot verification) are permitted.
- **Anti-Bot Protection (Cloudflare Turnstile)**: Integrated with automatic token refresh and widget reset on expiry or failure.
- **Voluntary Geolocation & Plus Codes**: Location is requested only on explicit user click using Photon / OpenStreetMap reverse geocoding, with an offline dataset fallback and built-in Open Location Code helpers (`lib/pluscode.js` — no external `pluscode` npm package).
- **Emergency Panic Button**: Instantly purges `localStorage` and `sessionStorage`, replaces browser history, and redirects to a safe educational site.
- **UN & Local HRC Action Portal**: Generates formal complaint PDFs (`jsPDF`) and shareable Community Caution Cards (HTML5 Canvas + QR code) entirely client-side.
- **Privacy Policy**: See [PRIVACY.md](PRIVACY.md) or visit `/privacy` for full details on our zero-logging architecture and security storage disclosures.

## 🛠️ Tech Stack

- **Framework**: Next.js 16 (App Router) & React 19
- **Styling**: Tailwind CSS 4
- **Maps**: Leaflet, React-Leaflet & `react-leaflet-cluster`
- **Database**: Firebase Firestore (`firebase/firestore/lite` on client + Edge-compatible REST API in `lib/edgeFirebase.js`)
- **Security**: Cloudflare Turnstile (`@marsidev/react-turnstile`), Web Crypto API (`AES-GCM`), strict `firestore.rules`
- **Client-Side Docs & Media**: `jspdf`, `qrcode`, native `CompressionStream` / `DecompressionStream`
- **Deployment**: Vercel / Cloudflare Workers (`@opennextjs/cloudflare`)

## 🔌 API Routes (Edge Runtime)

| Route | Purpose |
| --- | --- |
| `POST /api/verify-turnstile` | Verifies Cloudflare Turnstile tokens server-side |
| `POST /api/track-report` | Fetches a report using its secret tracking code |
| `POST /api/update-status` | Updates case status via tracking-code authentication |
| `POST /api/edit-report` | Edits report details & case status (all 3 types) with tracking-code 2FA verification |
| `GET/POST /api/geocode` | Forward geocoding (Plus Codes, Photon, Nominatim fallback) |
| `GET/POST /api/reverse-geocode` | Reverse geocoding with caching and coordinate fallback |

## 🚀 Getting Started

### 1. Clone the repository
```bash
git clone https://github.com/SOGI-Shield/SOGI-Shield.git
cd SOGI-Shield
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
Copy `.env.example` to `.env.local` and fill in your Firebase and Cloudflare Turnstile keys:
```bash
cp .env.example .env.local
```

### 4. Firebase Setup
- Create a Firebase project and enable **Cloud Firestore**.
- Deploy the strict schema rules in `firestore.rules`.
- For Edge API routes (`/api/track-report`, `/api/update-status`, `/api/edit-report`), configure `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, and `NEXT_PUBLIC_FIREBASE_PROJECT_ID`.

### 5. Run locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 6. Lint & Build
```bash
npm run lint
npm run build
```

### 7. Deployment
- **Vercel**: Connect the repository and set the environment variables in your Vercel project settings. Make sure your exact production hostname (without `https://` or trailing `/`) is added in Cloudflare Turnstile **Hostname Management**.
- **Cloudflare Workers (OpenNext)**: Run `npm run deploy` (`opennextjs-cloudflare build && opennextjs-cloudflare deploy`).

## 🤝 Contribution Guidelines
We welcome contributions to SOGI-Shield. Please ensure all PRs preserve our zero-touch moderation, strict Firestore schema validation, and privacy-first architecture.

## 📄 License
This project is licensed under the [GNU General Public License v3.0](LICENSE) — see the [LICENSE](LICENSE) file for details.
