'use strict';

const crypto = require('crypto');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LIMITS = {
    nameMin: 2,
    nameMax: 100,
    emailMax: 254,
    serviceMax: 100,
    messageMin: 10,
    messageMax: 2000,
};
const FETCH_TIMEOUT_MS = 8000;
const WEBHOOK_TIMEOUT_MS = 4000;

function escapeHtml(value) {
    return String(value == null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function parseBody(req) {
    const raw = req && req.body;
    if (raw == null) return {};
    if (typeof raw === 'string') {
        try {
            const parsed = JSON.parse(raw);
            return parsed && typeof parsed === 'object' ? parsed : null;
        } catch {
            return null;
        }
    }
    return typeof raw === 'object' ? raw : null;
}

function validatePayload(body) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const service = typeof body.service === 'string' ? body.service.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (name.length < LIMITS.nameMin || name.length > LIMITS.nameMax) {
        return { error: 'Please enter a valid name (2-100 characters).' };
    }
    if (!email || email.length > LIMITS.emailMax || !EMAIL_RE.test(email)) {
        return { error: 'Please enter a valid email address.' };
    }
    if (service.length > LIMITS.serviceMax) {
        return { error: 'Service selection is too long.' };
    }
    if (message.length < LIMITS.messageMin || message.length > LIMITS.messageMax) {
        return { error: 'Please enter a message between 10 and 2000 characters.' };
    }
    if (body.consent !== true) {
        return { error: 'Please agree to let Aurexx Ops use these details to reply to your inquiry.' };
    }

    return {
        data: {
            name,
            email,
            service: service || 'General Inquiry',
            message,
        },
    };
}

function fetchOptions(body, timeoutMs) {
    const opts = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    };
    const t = timeoutMs || FETCH_TIMEOUT_MS;
    if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
        opts.signal = AbortSignal.timeout(t);
    }
    return opts;
}

// Fire-and-forget lead webhook to the local Jarvis Command Center.
// Never blocks or fails the contact form — local Mac may be offline.
function notifyJarvisWebhook(lead) {
    const baseUrl = (process.env.JARVIS_WEBHOOK_URL || '').trim().replace(/\/+$/, '');
    const secret = (process.env.JARVIS_WEBHOOK_SECRET || '').trim();
    if (!baseUrl || !secret) return;

    const payload = {
        name: lead.name,
        email: lead.email,
        interest: lead.service,
        notes: lead.message,
        source: 'aurexxops-web',
    };
    const opts = fetchOptions(payload, WEBHOOK_TIMEOUT_MS);
    opts.headers['X-Jarvis-Webhook-Secret'] = secret;

    fetch(`${baseUrl}/api/webhooks/lead`, opts)
        .then((response) => {
            if (!response.ok) {
                console.error('[contact] jarvis webhook responded', response.status);
            }
        })
        .catch((err) => {
            const rawMsg = err && err.message ? String(err.message) : 'error';
            const safeMsg = secret ? rawMsg.split(secret).join('[REDACTED]') : rawMsg;
            console.error('[contact] jarvis webhook skipped:', safeMsg);
        });
}

// Fire-and-forget lead insert into Supabase crm_leads (cloud CRM mirror).
// Uses SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY (preferred) or SUPABASE_API_KEY.
// Never blocks or fails the contact form.
function notifySupabaseLead(lead) {
    const baseUrl = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
    const key = ((process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim()
        || (process.env.SUPABASE_API_KEY || '').trim());
    if (!baseUrl || !key) return;

    const email = String(lead.email || '').trim().toLowerCase();
    const source = 'aurexxops-web';
    const createdDay = new Date().toISOString().slice(0, 10);
    const dedupeKey = crypto
        .createHash('sha1')
        .update(`${email}|${source}|${createdDay}`)
        .digest('hex');

    const row = {
        dedupe_key: dedupeKey,
        name: String(lead.name || '').slice(0, 120),
        email,
        phone: '',
        interest: String(lead.service || 'General Inquiry').slice(0, 120),
        source,
        status: 'new',
        client_slug: 'aurexxops',
        stage: 'New',
        notes: String(lead.message || '').slice(0, 1000),
    };

    const opts = fetchOptions(row, WEBHOOK_TIMEOUT_MS);
    opts.headers.apikey = key;
    opts.headers.Authorization = `Bearer ${key}`;
    opts.headers.Prefer = 'resolution=merge-duplicates,return=minimal';

    fetch(`${baseUrl}/rest/v1/crm_leads?on_conflict=dedupe_key`, opts)
        .then((response) => {
            if (!response.ok) {
                console.error('[contact] supabase insert responded', response.status);
            }
        })
        .catch((err) => {
            const rawMsg = err && err.message ? String(err.message) : 'error';
            const safeMsg = key ? rawMsg.split(key).join('[REDACTED]') : rawMsg;
            console.error('[contact] supabase insert skipped:', safeMsg);
        });
}

async function sendTelegramAlert(lead, botToken, chatId) {
    const text = [
        '<b>New Aurexxops Website Lead</b>',
        '',
        `<b>Name:</b> ${escapeHtml(lead.name)}`,
        `<b>Email:</b> ${escapeHtml(lead.email)}`,
        `<b>Service:</b> ${escapeHtml(lead.service)}`,
        '<b>Message:</b>',
        escapeHtml(lead.message),
    ].join('\n');

    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
    const response = await fetch(url, fetchOptions({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
        reply_markup: {
            inline_keyboard: [
                [
                    { text: 'Draft Reply & Plan', callback_data: 'lead:plan' },
                    { text: 'Save Lead', callback_data: 'lead:save' },
                ],
                [
                    { text: 'Ignore', callback_data: 'lead:ignore' },
                ],
            ],
        },
    }));

    if (!response.ok) {
        throw new Error(`Telegram API responded with ${response.status}`);
    }
}

async function sendOptionalEmail(lead, apiKey, toEmail, fromEmail) {
    const html = [
        '<h2>New Aurexxops Website Lead</h2>',
        `<p><strong>Name:</strong> ${escapeHtml(lead.name)}</p>`,
        `<p><strong>Email:</strong> ${escapeHtml(lead.email)}</p>`,
        `<p><strong>Service:</strong> ${escapeHtml(lead.service)}</p>`,
        `<p><strong>Message:</strong><br>${escapeHtml(lead.message).replace(/\n/g, '<br>')}</p>`,
    ].join('\n');

    const text = [
        'New Aurexxops Website Lead',
        `Name: ${lead.name}`,
        `Email: ${lead.email}`,
        `Service: ${lead.service}`,
        `Message: ${lead.message}`,
    ].join('\n');

    const opts = fetchOptions({
        from: fromEmail || 'Aurexxops <onboarding@resend.dev>',
        to: [toEmail],
        reply_to: lead.email,
        subject: `New Lead: ${lead.service} - ${lead.name}`,
        html,
        text,
    });
    opts.headers.Authorization = `Bearer ${apiKey}`;

    const response = await fetch('https://api.resend.com/emails', opts);
    if (!response.ok) {
        throw new Error(`Resend API responded with ${response.status}`);
    }
}

module.exports = async function handler(req, res) {
    if (!req || req.method !== 'POST') {
        if (res && typeof res.setHeader === 'function') {
            res.setHeader('Allow', 'POST');
        }
        return res.status(405).json({ ok: false, error: 'Method not allowed.' });
    }

    const body = parseBody(req);
    if (!body) {
        return res.status(400).json({ ok: false, error: 'Invalid JSON payload.' });
    }

    // Silent drop for automated honeypot submissions
    const honeypot = typeof body._gotcha === 'string' ? body._gotcha.trim() : '';
    if (honeypot) {
        return res.status(200).json({
            ok: true,
            message: 'Thank you! Your message has been sent successfully.',
        });
    }

    const validation = validatePayload(body);
    if (validation.error) {
        return res.status(400).json({ ok: false, error: validation.error });
    }

    const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
    const chatId = (process.env.TELEGRAM_CHAT_ID || '').trim();
    if (!botToken || !chatId) {
        return res.status(503).json({
            ok: false,
            error: 'Contact service is temporarily unavailable.',
        });
    }

    try {
        await sendTelegramAlert(validation.data, botToken, chatId);
    } catch (err) {
        const errName = err && err.name ? err.name : 'Error';
        const rawMsg = err && err.message ? String(err.message) : 'unknown';
        const safeMsg = botToken ? rawMsg.split(botToken).join('[REDACTED]') : rawMsg;
        console.error('[contact] telegram failed:', errName, safeMsg);
        return res.status(502).json({
            ok: false,
            error: 'Unable to deliver your message right now.',
        });
    }

    // Optional: mirror the lead into the local Jarvis CRM + Supabase cloud CRM
    // (both non-blocking; the site works even when the Mac is offline).
    notifyJarvisWebhook(validation.data);
    notifySupabaseLead(validation.data);

    const resendKey = (process.env.RESEND_API_KEY || '').trim();
    const contactToEmail = (process.env.CONTACT_TO_EMAIL || '').trim();
    if (resendKey && contactToEmail) {
        try {
            await sendOptionalEmail(
                validation.data,
                resendKey,
                contactToEmail,
                (process.env.CONTACT_FROM_EMAIL || '').trim()
            );
        } catch (err) {
            console.error('[contact] optional email skipped:', err && err.message ? err.message : 'error');
        }
    }

    return res.status(200).json({
        ok: true,
        message: 'Thank you! Your message has been sent successfully.',
    });
};
