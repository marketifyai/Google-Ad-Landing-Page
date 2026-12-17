const crypto = require('crypto');
const nodemailer = require('nodemailer');

const ALLOWED_BUDGETS = new Set([
  '',
  'Below ₹5,000',
  '₹5,000–₹10,000',
  '₹10,000–₹25,000',
  '₹25,000–₹50,000',
  'Above ₹50,000',
  'Not Decided',
]);

const ALLOWED_CAMPAIGNS = new Set([
  'Google Search Ads',
  'Google Display Ads',
  'Google Shopping Ads',
  'YouTube Ads',
  'Performance Max',
  'Complete Google Ads Management',
  'Not Sure',
]);

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;

const ipBuckets = new Map();
const recentLeadHashes = new Map();

function pruneMaps(now) {
  for (const [key, entries] of ipBuckets.entries()) {
    const active = entries.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
    if (active.length === 0) {
      ipBuckets.delete(key);
    } else {
      ipBuckets.set(key, active);
    }
  }
  for (const [hash, ts] of recentLeadHashes.entries()) {
    if (now - ts >= DUPLICATE_WINDOW_MS) {
      recentLeadHashes.delete(hash);
    }
  }
}

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function cleanText(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value.replace(/\0/g, '').trim().slice(0, maxLen);
}

function stripHeaderBreaks(value) {
  return String(value || '').replace(/[\r\n]+/g, ' ').trim();
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeWebsiteUrl(raw) {
  const trimmed = cleanText(raw, 300);
  if (!trimmed) return { valid: true, value: '' };
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, value: '' };
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return { valid: false, value: '' };
    }
    return { valid: true, value: parsed.toString() };
  } catch {
    return { valid: false, value: '' };
  }
}

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return {};
}

function isOriginAllowed(req) {
  const configured = process.env.ALLOWED_ORIGINS;
  if (!configured || !configured.trim()) return true;
  const origin = req.headers.origin || '';
  if (!origin) return true;
  const allowed = configured
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return allowed.includes(origin);
}

function validatePayload(raw) {
  const errors = {};

  // Honeypot & timing checks
  if (cleanText(raw.companyWebsite, 200)) {
    return { isSpam: true, errors };
  }
  if (raw.formLoadedAt !== undefined && raw.formLoadedAt !== '') {
    const loadedAt = Number(raw.formLoadedAt);
    if (Number.isFinite(loadedAt) && Date.now() - loadedAt < 1200) {
      return { isSpam: true, errors };
    }
  }

  const fullName = cleanText(raw.fullName, 100);
  const businessName = cleanText(raw.businessName, 150);
  const workEmail = cleanText(raw.workEmail, 160).toLowerCase();
  const phoneNumber = cleanText(raw.phoneNumber, 30);
  const businessLocation = cleanText(raw.businessLocation, 150);
  const monthlyBudget = cleanText(raw.monthlyBudget, 40);
  const campaignRequirement = cleanText(raw.campaignRequirement, 80);
  const message = cleanText(raw.message, 2000);
  const privacyConsent = raw.privacyConsent === true || raw.privacyConsent === 'true';

  if (fullName.length < 2) {
    errors.fullName = 'Please enter your full name.';
  }
  if (businessName.length < 2) {
    errors.businessName = 'Please enter your business name.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(workEmail)) {
    errors.workEmail = 'Please enter a valid work email address.';
  }

  const phoneDigits = phoneNumber.replace(/\D/g, '');
  if (phoneDigits.length < 7 || phoneDigits.length > 15) {
    errors.phoneNumber = 'Please enter a valid phone number.';
  }

  if (businessLocation.length < 2) {
    errors.businessLocation = 'Please enter your business location.';
  }

  const websiteCheck = normalizeWebsiteUrl(raw.websiteUrl);
  if (!websiteCheck.valid) {
    errors.websiteUrl = 'Please enter a valid website URL (e.g. https://example.com).';
  }

  if (!ALLOWED_BUDGETS.has(monthlyBudget)) {
    errors.monthlyBudget = 'Please select a valid monthly advertising budget option.';
  }

  if (!ALLOWED_CAMPAIGNS.has(campaignRequirement)) {
    errors.campaignRequirement = 'Please select a campaign requirement.';
  }

  if (!privacyConsent) {
    errors.privacyConsent = 'Please confirm privacy consent so our team can respond to your enquiry.';
  }

  const attribution = {
    pageUrl: cleanText(raw.pageUrl, 400),
    utmSource: cleanText(raw.utmSource, 100),
    utmMedium: cleanText(raw.utmMedium, 100),
    utmCampaign: cleanText(raw.utmCampaign, 150),
    utmTerm: cleanText(raw.utmTerm, 150),
    utmContent: cleanText(raw.utmContent, 150),
    gclid: cleanText(raw.gclid, 150),
  };

  return {
    isSpam: false,
    errors,
    data: {
      fullName,
      businessName,
      workEmail,
      phoneNumber,
      phoneDigits,
      websiteUrl: websiteCheck.value,
      businessLocation,
      monthlyBudget: monthlyBudget || 'Not specified',
      campaignRequirement,
      message,
      attribution,
    },
  };
}

function buildEmailContent(lead, leadId, submittedAtIst) {
  const safeSubject = stripHeaderBreaks(
    `[Google Ads Lead] ${lead.businessName} — ${lead.campaignRequirement}`
  );

  const rows = [
    ['Lead ID', leadId],
    ['Full Name', lead.fullName],
    ['Business Name', lead.businessName],
    ['Work Email', lead.workEmail],
    ['Phone Number', lead.phoneNumber],
    ['Business Location', lead.businessLocation],
    ['Website URL', lead.websiteUrl || 'Not provided'],
    ['Monthly Ad Budget', lead.monthlyBudget],
    ['Campaign Requirement', lead.campaignRequirement],
    ['Message', lead.message || 'Not provided'],
    ['Submitted At (IST)', submittedAtIst],
    ['Landing Page URL', lead.attribution.pageUrl || 'https://marketifyai.in/google-ads-agency-in-delhi/'],
    ['UTM Source / Medium', [lead.attribution.utmSource, lead.attribution.utmMedium].filter(Boolean).join(' / ') || 'Direct / Not set'],
    ['UTM Campaign / Term', [lead.attribution.utmCampaign, lead.attribution.utmTerm].filter(Boolean).join(' / ') || 'Not set'],
    ['GCLID', lead.attribution.gclid || 'Not set'],
  ];

  const text = rows.map(([label, val]) => `${label}: ${val}`).join('\n');

  const htmlRows = rows
    .map(
      ([label, val]) => `
      <tr>
        <td style="padding:10px 14px;border-bottom:1px solid #262626;color:#9CA3AF;font-weight:600;width:190px;vertical-align:top;">${escapeHtml(label)}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #262626;color:#F9FAFB;white-space:pre-line;">${escapeHtml(val)}</td>
      </tr>`
    )
    .join('');

  const html = `
  <div style="background:#0B0B0B;padding:24px;font-family:Arial,Helvetica,sans-serif;">
    <div style="max-width:640px;margin:0 auto;background:#141414;border:1px solid #2A2A2A;border-radius:16px;overflow:hidden;">
      <div style="background:#11E44F;color:#121212;padding:18px 24px;">
        <h2 style="margin:0;font-size:20px;line-height:1.3;">New Google Ads Enquiry — Marketify AI</h2>
        <p style="margin:4px 0 0;font-size:13px;font-weight:600;">Delhi NCR Landing Page Lead Submission</p>
      </div>
      <div style="padding:20px 24px;">
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          ${htmlRows}
        </table>
      </div>
    </div>
  </div>`;

  return { subject: safeSubject, text, html };
}

async function sendViaResend({ to, cc, replyTo, subject, text, html }) {
  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL || 'Marketify AI Leads <onboarding@resend.dev>';

  const body = {
    from: fromEmail,
    to,
    reply_to: replyTo,
    subject,
    text,
    html,
  };
  if (cc.length > 0) {
    body.cc = cc;
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Resend API error (${response.status}): ${errText}`);
  }

  return response.json();
}

async function sendViaSmtp({ to, cc, replyTo, subject, text, html }) {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE
    ? process.env.SMTP_SECURE === 'true'
    : port === 465;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const fromName = stripHeaderBreaks(process.env.SMTP_FROM_NAME || 'Marketify AI Leads');

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  const mailOptions = {
    from: `"${fromName}" <${user}>`,
    to: to.join(', '),
    replyTo,
    subject,
    text,
    html,
  };
  if (cc.length > 0) {
    mailOptions.cc = cc.join(', ');
  }

  return new Promise((resolve, reject) => {
    transporter.sendMail(mailOptions, (err, info) => {
      if (err) reject(err);
      else resolve(info);
    });
  });
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({
      ok: false,
      error: 'Method not allowed.',
    });
  }

  if (!isOriginAllowed(req)) {
    return res.status(403).json({
      ok: false,
      error: 'Request origin is not permitted.',
    });
  }

  const now = Date.now();
  pruneMaps(now);

  const clientIp = getClientIp(req);
  const hits = ipBuckets.get(clientIp) || [];
  if (hits.length >= RATE_LIMIT_MAX_REQUESTS) {
    res.setHeader('Retry-After', '900');
    return res.status(429).json({
      ok: false,
      error: 'Too many enquiries submitted from your network. Please wait a few minutes or call +91 9899592588.',
    });
  }
  hits.push(now);
  ipBuckets.set(clientIp, hits);

  const rawBody = parseBody(req);
  const validation = validatePayload(rawBody);

  if (validation.isSpam) {
    return res.status(400).json({
      ok: false,
      error: 'Unable to process your submission. Please refresh and try again.',
    });
  }

  if (Object.keys(validation.errors).length > 0) {
    return res.status(400).json({
      ok: false,
      error: 'Please check the highlighted fields and try again.',
      fields: validation.errors,
    });
  }

  const lead = validation.data;
  const payloadHash = crypto
    .createHash('sha256')
    .update(`${lead.workEmail}|${lead.phoneDigits}|${lead.campaignRequirement}`)
    .digest('hex');

  if (recentLeadHashes.has(payloadHash)) {
    return res.status(409).json({
      ok: false,
      code: 'DUPLICATE_SUBMISSION',
      error: 'We already received your consultation request. Our team will get back to you soon.',
    });
  }

  const hasResend = Boolean(process.env.RESEND_API_KEY && process.env.RESEND_API_KEY.trim());
  const hasSmtp = Boolean(
    process.env.SMTP_USER &&
      process.env.SMTP_USER.trim() &&
      process.env.SMTP_PASS &&
      process.env.SMTP_PASS.trim()
  );

  if (!hasResend && !hasSmtp) {
    return res.status(503).json({
      ok: false,
      code: 'EMAIL_NOT_CONFIGURED',
      error:
        'Lead email delivery is not configured on the server yet. Please reach Marketify AI directly at info@marketifyai.in or +91 9899592588.',
    });
  }

  const toList = (process.env.LEAD_TO_EMAIL || 'marketifyai@gmail.com')
    .split(',')
    .map((e) => e.trim())
    .filter(Boolean);
  const ccList = (process.env.LEAD_CC_EMAIL || '')
    .split(',')
    .map((e) => e.trim())
    .filter(Boolean);

  const leadId = `MKT-${now.toString(36).toUpperCase()}-${crypto
    .randomBytes(2)
    .toString('hex')
    .toUpperCase()}`;

  const submittedAtIst = new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(now));

  const emailContent = buildEmailContent(lead, leadId, submittedAtIst);

  try {
    if (hasResend) {
      await sendViaResend({
        to: toList,
        cc: ccList,
        replyTo: lead.workEmail,
        ...emailContent,
      });
    } else {
      await sendViaSmtp({
        to: toList,
        cc: ccList,
        replyTo: lead.workEmail,
        ...emailContent,
      });
    }

    recentLeadHashes.set(payloadHash, now);

    return res.status(200).json({
      ok: true,
      leadId,
      message:
        'Thank you. Your Google Ads consultation enquiry has been received by the Marketify AI team.',
    });
  } catch (err) {
    console.error('Lead email delivery failed:', err);
    return res.status(502).json({
      ok: false,
      code: 'EMAIL_DELIVERY_FAILED',
      error:
        'We could not deliver your enquiry right now due to an email server issue. Please call +91 9899592588 or email info@marketifyai.in.',
    });
  }
};
