const { createHmac } = require('node:crypto');

const ADMIN_URL = 'https://www.alaminpergolas.com/admin';
const LANDING_LABELS = {
  home: 'الصفحة الرئيسية',
  roof: 'برجولات روف',
  garden: 'برجولات حدائق'
};

function formatLeadAlert(requestId, lead) {
  const safeName = String(lead.name || '').trim();
  const safePhone = String(lead.phone || '').trim();
  const safeService = String(lead.service || '').trim();
  const safeCity = String(lead.city || '').trim();
  const safePage = LANDING_LABELS[lead.landingPage] || String(lead.landingPage || 'home');
  const rawMsg = String(lead.message || '').trim();
  const safeMsg = rawMsg.length > 400 ? rawMsg.slice(0, 400) + '…' : rawMsg;
  const waPhone = safePhone.startsWith('0') ? '20' + safePhone.slice(1) : safePhone;

  const lines = [
    '🔔 طلب معاينة جديد — الأمين للبرجولات',
    `الاسم: ${safeName}`,
    `الهاتف: ${safePhone}`,
    `الخدمة: ${safeService}`,
    `المنطقة: ${safeCity}`,
    `الصفحة: ${safePage}`
  ];
  if (safeMsg) lines.push(`التفاصيل: ${safeMsg}`);
  lines.push(`واتساب مباشر: https://wa.me/${waPhone}`);
  lines.push(`لوحة الإدارة: ${ADMIN_URL}`);
  lines.push(`مرجع الطلب: ${requestId}`);
  return lines.join('\n');
}

function signWebhookBody(body, secret) {
  return 'sha256=' + createHmac('sha256', secret).update(body).digest('hex');
}

async function processLeadOutbox(requestId, deps) {
  const {
    doc,
    transaction,
    time,
    config = {},
    fetchImpl = globalThis.fetch,
    timeoutMs = 10000
  } = deps;

  if (!requestId || typeof requestId !== 'string') {
    throw new Error('invalid-request-id');
  }

  const outboxRef = doc('_lead_outbox/' + requestId);
  const leadRef = doc('leads/' + requestId);

  const hasTelegram = Boolean(config.telegramBotToken && config.telegramChatId);
  const hasWebhook = Boolean(
    typeof config.webhookUrl === 'string' && /^https:\/\/.+/.test(config.webhookUrl.trim())
  );

  // 1. Atomically verify idempotency and claim the outbox record
  const claim = await transaction(async (tx) => {
    const outboxSnap = await tx.get(outboxRef);
    const outbox = outboxSnap.data();
    if (!outbox || outbox.state === 'sent' || outbox.state === 'skipped') {
      return { action: 'noop', state: outbox ? outbox.state : 'missing' };
    }
    const leadSnap = await tx.get(leadRef);
    const lead = leadSnap.data();
    if (!lead) {
      tx.set(outboxRef, { state: 'skipped', reason: 'lead-missing', updatedAt: time() }, { merge: true });
      return { action: 'skipped', reason: 'lead-missing' };
    }
    if (!hasTelegram && !hasWebhook) {
      tx.set(outboxRef, { state: 'skipped', reason: 'no-channel-configured', updatedAt: time() }, { merge: true });
      return { action: 'skipped', reason: 'no-channel-configured' };
    }
    const attempts = Number(outbox.attempts || 0) + 1;
    tx.set(outboxRef, { state: 'processing', attempts, updatedAt: time() }, { merge: true });
    return { action: 'send', lead, attempts };
  });

  if (claim.action !== 'send') {
    return { status: claim.action === 'noop' ? 'already-handled' : 'skipped', reason: claim.reason || claim.state };
  }

  // 2. Dispatch outside the transaction so network I/O never holds Firestore locks
  const channels = [];
  const failures = [];
  const alertText = formatLeadAlert(requestId, claim.lead);

  if (hasTelegram) {
    try {
      const res = await fetchImpl(
        `https://api.telegram.org/bot${config.telegramBotToken}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: config.telegramChatId,
            text: alertText,
            disable_web_page_preview: true
          }),
          signal: AbortSignal.timeout(timeoutMs)
        }
      );
      if (!res || !res.ok) failures.push('telegram');
      else channels.push('telegram');
    } catch {
      failures.push('telegram');
    }
  }

  if (hasWebhook) {
    try {
      const body = JSON.stringify({
        event: 'lead.created',
        requestId,
        adminUrl: ADMIN_URL,
        lead: {
          name: claim.lead.name,
          phone: claim.lead.phone,
          service: claim.lead.service,
          city: claim.lead.city,
          landingPage: claim.lead.landingPage,
          message: claim.lead.message || ''
        }
      });
      const headers = { 'Content-Type': 'application/json' };
      if (config.webhookSecret) {
        headers['X-Alamin-Signature'] = signWebhookBody(body, config.webhookSecret);
      }
      const res = await fetchImpl(config.webhookUrl.trim(), {
        method: 'POST',
        headers,
        body,
        signal: AbortSignal.timeout(timeoutMs)
      });
      if (!res || !res.ok) failures.push('webhook');
      else channels.push('webhook');
    } catch {
      failures.push('webhook');
    }
  }

  // 3. Record delivery outcome without storing PII or secrets in status fields
  if (failures.length === 0) {
    await transaction(async (tx) => {
      tx.set(
        outboxRef,
        { state: 'sent', channels, sentAt: time(), updatedAt: time(), lastError: null },
        { merge: true }
      );
    });
    return { status: 'sent', channels };
  }

  await transaction(async (tx) => {
    tx.set(
      outboxRef,
      {
        state: 'failed',
        channels,
        failedChannels: failures,
        updatedAt: time(),
        lastError: 'delivery-failed:' + failures.join(',')
      },
      { merge: true }
    );
  });
  throw new Error('notification-delivery-failed:' + failures.join(','));
}

module.exports = { formatLeadAlert, signWebhookBody, processLeadOutbox };
