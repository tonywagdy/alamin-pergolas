# دليل الجاهزية والنشر التدريجي (Go-Live & Rollback Checklist)

> **قاعدة أمان أساسية:** لا تفعّل أي ميزة جديدة على الإنتاج (`www.alaminpergolas.com`) قبل إتمام بوابات المرحلة 0 وتجربة النسخة في بيئة معاينة (Preview) أولًا.
> لإعدادات GA4 وGoogle Ads ومخطط الحملة الإعلانية الأولى راجع أيضًا [production-readiness.md](./production-readiness.md).

---

## 1. بوابة المرحلة 0 (فحص الإنتاج والنسخ الاحتياطي)
- [ ] **نسخة احتياطية كاملة وقابلة للاسترجاع** لقاعدة Firestore (`ai-studio-c9dea870-1bc9-4dc9-9cf3-99089ddb6a4a`) وملفات Firebase Storage، مع تجربة استرجاع حقيقية في مشروع تجريبي.
- [ ] **تفعيل الجداول اليومية التلقائية للنسخ الاحتياطي** في Google Cloud / Firestore.
- [ ] **مراجعة مطابقة القواعد الحالية** في Firebase Console مع `firestore.rules` و`storage.rules` في هذا الفرع.
- [ ] **التحقق من 2FA / MFA** على حساب Google الإداري وحسابات Vercel وGitHub.
- [ ] **فحص App Check:** تسجيل النطاقات (`www.alaminpergolas.com` و`alaminpergolas.com` ونطاق المعاينة) في reCAPTCHA Enterprise وضبط `VITE_RECAPTCHA_ENTERPRISE_SITE_KEY`، واختباره في وضع المراقبة (Monitoring) قبل تفعيل الإلزام (Enforcement).

---

## 2. بوابة CI واختبارات القواعد (GitHub Actions)
عند فتح Pull Request إلى `main`، يشغّل [.github/workflows/main.yml](../.github/workflows/main.yml) تلقائيًا على Node 22 + Java 17:
- `npm ci`
- `npm run test` (39 اختبار وحدة ورندر)
- `npm run test:rules` (قواعد **Firestore + Storage** على محاكي Firebase الكامل)
- `npm run build` و`node --test tests/build.test.mjs` (بناء الموقع + SEO + فحص `vercel.json`)
- `node --check` لجميع ملفات `functions/` (`index.js`, `intake.js`, `notify.js`, `set-admin-claim.js`)
- `npm audit --omit=dev`

لا تدمج الـ PR قبل نجاح جميع الخطوات بالكامل باللون الأخضر.

---

## 3. تهيئة أسرار Cloud Functions وترقية الصلاحيات
1. **إعداد الأسرار المطلوبة في Firebase Secret Manager:**
   ```bash
   firebase functions:secrets:set LEAD_RATE_SECRET
   # احتفظ بـ GEMINI_API_KEY كما هو مضبوط مسبقًا
   ```
2. **(اختياري) إعداد إشعارات الطلبات الفورية (`notifyNewLead`):**
   - عبر Telegram: ضبط `TELEGRAM_BOT_TOKEN` و`TELEGRAM_CHAT_ID` في بيئة Cloud Functions.
   - عبر Webhook موقّع: ضبط `LEAD_WEBHOOK_URL` (يجب أن يبدأ بـ `https://`) و`LEAD_WEBHOOK_SECRET` (يُرسل التوقيع في ترويسة `X-Alamin-Signature: sha256=...`).
   - إذا لم يُضبط أي منهما، تسجّل الدالة `_lead_outbox` بحالة `skipped` بأمان دون أي أخطاء.
3. **منح Custom Claims للإدارة (اختياري/موصى به قبل إضافة فريق):**
   ```bash
   node functions/set-admin-claim.js --email twagdy067@gmail.com --role owner
   # لإضافة مدير إضافي:
   node functions/set-admin-claim.js --email member@example.com --role admin
   ```
   > بعد منح الـ Claim يحتاج المستخدم لتسجيل الخروج وإعادة الدخول لتحديث الـ ID Token.

---

## 4. خطة الإطلاق التدريجي (Staged Feature-Flag Rollout)
1. **الخطوة الأولى (آمنة 100% — الوضع الافتراضي):**
   - نشر `firestore.rules` و`storage.rules` و`functions` والواجهة الجديدة مع إبقاء `VITE_LEAD_INTAKE` و`VITE_GALLERY_STORAGE` فارغين.
   - اختبار تسجيل دخول الإدارة، عرض الطلبات، محرر الـ CRM والأرشفة، سجل النشاط، ومعرض الصور.
2. **الخطوة الثانية (تفعيل استقبال الطلبات عبر `createLead`):**
   - بعد التأكد من عمل App Check ونشر `createLead` وضبط `LEAD_RATE_SECRET`:
   - ضبط `VITE_LEAD_INTAKE=callable` في Vercel وإعادة النشر.
   - اختبار إرسال طلب حقيقي والتأكد من وصوله في `leads` و`_lead_outbox` وعدم التكرار.
   - بعد الاستقرار التام، يمكن لاحقًا إغلاق `allow create` المباشر للزوار في `firestore.rules`.
3. **الخطوة الثالثة (تفعيل رفع الصور عبر Firebase Storage):**
   - بعد التأكد من نجاح `storage.rules` في CI ونشرها:
   - ضبط `VITE_GALLERY_STORAGE=enabled` في Vercel وإعادة النشر.
   - رفع صورة تجريبية من لوحة الإدارة والتأكد من توليد `full` و`thumb.webp` وظهورها في المعرض العام، ومراقبة جرد الترحيل (`migrationInventory`) قبل أي ترحيل للصور القديمة.

---

## 5. خطة الرجوع الفوري (Instant Rollback)
- **رجوع سريع لمسار الطلبات:** مسح قيمة `VITE_LEAD_INTAKE` في Vercel وإعادة النشر (يعود تلقائيًا للمسار المباشر المؤمّن بقواعد Firestore).
- **رجوع سريع لمسار صور المعرض:** مسح قيمة `VITE_GALLERY_STORAGE` في Vercel وإعادة النشر (تبقى الصور المرفوعة سابقًا تعمل بشكل طبيعي لأن العارض يدعم روابط Storage وBase64 معًا).
- **رجوع كامل للواجهة:** استخدام ميزة **Instant Rollback** في لوحة Vercel للإصدار السابق `8ba303e`.
