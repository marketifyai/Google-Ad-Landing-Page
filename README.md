# Marketify AI — Google Ads Agency in Delhi Landing Page

Dedicated, conversion-focused Google Ads landing page for **Marketify AI** (`https://marketifyai.in/google-ads-agency-in-delhi/`), organized in a clean flat root structure ready to preview locally and deploy to Vercel via GitHub.

---

## Folder Structure

```text
├── api/
│   └── submit-lead.js                 # Vercel Node.js serverless lead handler (SMTP / Resend)
├── .env.example
├── .gitignore
├── .vercelignore
├── 404.html                           # Branded 404 page
├── delhi-ncr-google-ads-map.svg       # Delhi NCR geo-targeting diagram
├── google-ads-agency-delhi-og.png     # 1200x630 Open Graph preview banner
├── google-ads-campaign-visual.svg     # Google Search Ads flow diagram
├── index.html                         # Main Google Ads landing page
├── main.js                            # Tracking config + validation, FAQ, mobile menu & tracking
├── marketify-ai-favicon.png           # Official Marketify AI favicon
├── package.json
├── privacy-policy.html                # Privacy Policy page
├── README.md
├── robots.txt
├── sitemap.xml
├── styles.css                         # Marketify AI dark theme (#121212 / #11E44F)
├── terms-and-conditions.html          # Terms & Conditions page
└── vercel.json                        # Rewrites /google-ads-agency-in-delhi/ -> /index.html
```

---

## 1. Local Preview

- Double-click **`index.html`** directly in Chrome/Edge (or use VS Code Live Server).
- All styles, visuals, FAQ accordion, links (`privacy-policy.html`, `terms-and-conditions.html`), and form validation work locally.
- Form email submission (`/api/submit-lead`) runs on Vercel (or locally via `vercel dev`).

---

## 2. Deploy to Vercel via GitHub

1. Push all files in this folder to your GitHub repository.
2. In **Vercel Dashboard → Add New Project**, import the GitHub repository.
3. Keep **Framework Preset** as **Other**, leave **Build Command** empty, and leave **Output Directory** blank/default (`./`).
4. Add the Environment Variables below and deploy.

---

## 3. Configure Email Delivery (`marketifyai@gmail.com`) & Direct WhatsApp

The consultation form works in three layered ways:
1. **Direct WhatsApp Enquiry (`Send Enquiry Directly on WhatsApp`):** Pre-fills the visitor's form inputs directly into `https://wa.me/919899592588`—works immediately everywhere (including local preview and live Vercel) with zero configuration.
2. **Zero-Config Email Fallback (FormSubmit):** If Vercel SMTP/Resend env vars are not set yet, `main.js` falls back automatically to `https://formsubmit.co/ajax/marketifyai@gmail.com`. On your **first test submission** on the live site, open `marketifyai@gmail.com` and click the 1-time **"Activate Form"** link—all future form leads arrive directly in your inbox.
3. **Private Server-Side SMTP / Resend (Optional Recommended for Production):** Add these Environment Variables in **Vercel → Project Settings → Environment Variables**:

### Option A: Gmail SMTP (Recommended for `marketifyai@gmail.com`)
1. Enable **2-Step Verification** on `marketifyai@gmail.com`.
2. Create a 16-character App Password at `https://myaccount.google.com/apppasswords`.
3. Set in Vercel:

| Variable | Value |
| --- | --- |
| `LEAD_TO_EMAIL` | `marketifyai@gmail.com` |
| `LEAD_CC_EMAIL` | Optional (e.g. `marketify1@gmail.com,info@marketifyai.in`) |
| `SMTP_HOST` | `smtp.gmail.com` |
| `SMTP_PORT` | `465` |
| `SMTP_SECURE` | `true` |
| `SMTP_USER` | `marketifyai@gmail.com` |
| `SMTP_PASS` | `<16-character Gmail App Password>` |
| `SMTP_FROM_NAME` | `Marketify AI Leads` |

### Option B: Resend API
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `LEAD_TO_EMAIL=marketifyai@gmail.com`.

> Redeploy after saving Environment Variables in Vercel, then submit a test enquiry on the live page to verify delivery to `marketifyai@gmail.com`.

---

## 4. Configure Google Ads & GTM Conversion Tracking

Edit the `window.MARKETIFY_TRACKING_CONFIG` block at the top of **`main.js`** with your verified IDs (`gtmContainerId`, `ga4MeasurementId`, `googleAdsConversionId`, `googleAdsConversionLabel`).
Primary conversion (`generate_lead` + Google Ads `conversion`) fires **only** after `POST /api/submit-lead` returns `{ ok: true }`.
