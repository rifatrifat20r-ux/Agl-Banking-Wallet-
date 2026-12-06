const FIREBASE_DB_URL = "https://wallet-banking-default-rtdb.firebaseio.com/";
const BOT_TOKEN = "8898294688:AAH6ngVGDHwNJ1Fpri9OiNgd2nqCDvs9BFE"; 
const CHAT_ID = "7560607133";

const APP_BRAND_FULL = "AUREX GLOBAL LEDGER";
const APP_BRAND_SHORT = "AGL";
const ACCOUNT_PREFIX = "AGL-";

const TRANSACTION_FEES = {
    Deposit: 1.00,
    Withdraw: 2.00
};

const AGL_DIRECT_TRANSFER_METHOD = "💠 Aurex Global A/C (AGL-...) Transfer";

const DEFAULT_DASH_BANNERS = [
    {
        id: "banner_1",
        caption: "Instant Global & Local Transfers",
        image: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='220' viewBox='0 0 600 220'%3E%3Cdefs%3E%3ClinearGradient id='g1' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%230b192c'/%3E%3Cstop offset='100%25' stop-color='%231e3e62'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='600' height='220' fill='url(%23g1)'/%3E%3Ccircle cx='510' cy='50' r='90' fill='%23f59e0b' opacity='0.18'/%3E%3Ctext x='32' y='92' fill='%23f59e0b' font-size='28' font-weight='bold' font-family='sans-serif'%3EAUREX GLOBAL LEDGER%3C/text%3E%3Ctext x='32' y='132' fill='%23f8fafc' font-size='18' font-family='sans-serif'%3EFast, Secure & Instant Account Clearing%3C/text%3E%3C/svg%3E"
    },
    {
        id: "banner_2",
        caption: "Zero-Delay AGL Account Transfer",
        image: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='220' viewBox='0 0 600 220'%3E%3Cdefs%3E%3ClinearGradient id='g2' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%23111827'/%3E%3Cstop offset='100%25' stop-color='%23047857'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='600' height='220' fill='url(%23g2)'/%3E%3Ccircle cx='80' cy='180' r='85' fill='%2334d399' opacity='0.16'/%3E%3Ctext x='32' y='92' fill='%23fde68a' font-size='28' font-weight='bold' font-family='sans-serif'%3EAGL-XXXXXXXXXX DIRECT%3C/text%3E%3Ctext x='32' y='132' fill='%23ecfdf5' font-size='18' font-family='sans-serif'%3ESend Money to Any Verified Ledger A/C%3C/text%3E%3C/svg%3E"
    },
    {
        id: "banner_3",
        caption: "Special Promo & Alert Center",
        image: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='220' viewBox='0 0 600 220'%3E%3Cdefs%3E%3ClinearGradient id='g3' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%231e1b4b'/%3E%3Cstop offset='100%25' stop-color='%23b45309'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='600' height='220' fill='url(%23g3)'/%3E%3Ccircle cx='520' cy='170' r='80' fill='%23ffffff' opacity='0.12'/%3E%3Ctext x='32' y='92' fill='%23fef08a' font-size='28' font-weight='bold' font-family='sans-serif'%3EREWARDS & LIVE ALERTS%3C/text%3E%3Ctext x='32' y='132' fill='%23fffbeb' font-size='18' font-family='sans-serif'%3ECheck Offers Tab for Promo Codes & Notices%3C/text%3E%3C/svg%3E"
    },
    {
        id: "banner_4",
        caption: "24/7 Support & Multi-Currency",
        image: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='220' viewBox='0 0 600 220'%3E%3Cdefs%3E%3ClinearGradient id='g4' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%230f172a'/%3E%3Cstop offset='100%25' stop-color='%230369a1'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='600' height='220' fill='url(%23g4)'/%3E%3Ccircle cx='490' cy='45' r='80' fill='%2338bdf8' opacity='0.18'/%3E%3Ctext x='32' y='92' fill='%23f59e0b' font-size='28' font-weight='bold' font-family='sans-serif'%3EGLOBAL CURRENCY & HELP%3C/text%3E%3Ctext x='32' y='132' fill='%23e0f2fe' font-size='18' font-family='sans-serif'%3EInstant Converter & Direct Support Desk%3C/text%3E%3C/svg%3E"
    }
];

let deferredInstallPrompt = null;
let inboxSearchTimer = null;
let bannerSlideTimer = null;
let activeBannerIndex = 0;
let realtimeStreamSource = null;
let realtimeDebounceTimer = null;

function debouncedRenderInbox() {
    if (inboxSearchTimer) clearTimeout(inboxSearchTimer);
    inboxSearchTimer = setTimeout(() => {
        renderUserInboxHistory();
    }, 80);
}

function normalizePhoneDigits(p) {
    if (!p) return "";
    let d = String(p).replace(/\D/g, "");
    if (d.startsWith("880") && d.length > 10) d = d.slice(3);
    if (d.startsWith("0") && d.length >= 10) d = d.slice(1);
    return d;
}

function normalizeFullInternationalPhone(code, rawPhone) {
    const cleanCode = String(code || "+880").trim();
    const codeDigits = cleanCode.replace(/\D/g, "");
    let localDigits = String(rawPhone || "").replace(/\D/g, "");

    if (localDigits.startsWith("00") && localDigits.length > 8) {
        localDigits = localDigits.slice(2);
    }
    if (codeDigits && localDigits.startsWith(codeDigits) && localDigits.length > codeDigits.length + 5) {
        localDigits = localDigits.slice(codeDigits.length);
    }
    if (localDigits.startsWith("0") && localDigits.length >= 10) {
        localDigits = localDigits.slice(1);
    }

    const prefix = cleanCode.startsWith("+") ? cleanCode : `+${codeDigits}`;
    return `${prefix}${localDigits}`;
}

function isSameUserIdentity(a, b) {
    if (!a || !b) return false;
    if (a.accountNumber && b.accountNumber && String(a.accountNumber).trim().toUpperCase() === String(b.accountNumber).trim().toUpperCase()) {
        return true;
    }
    const pa = String(a.phone || "").replace(/\s+/g, "");
    const pb = String(b.phone || "").replace(/\s+/g, "");
    if (pa && pb && pa === pb) return true;

    const da = String(a.phone || "").replace(/\D/g, "");
    const db = String(b.phone || "").replace(/\D/g, "");
    if (da && db && da === db) return true;

    const ea = String(a.email || "").trim().toLowerCase();
    const eb = String(b.email || "").trim().toLowerCase();
    if (ea && eb && ea === eb) return true;

    return false;
}

function doesLoginMatchUser(user, inputRaw) {
    if (!user || !inputRaw) return false;
    const rawTrim = String(inputRaw).trim();
    const lowerRaw = rawTrim.toLowerCase();

    const uEmail = String(user.email || "").trim().toLowerCase();
    const uAcc = String(user.accountNumber || "").trim().toLowerCase();
    if (uEmail && uEmail === lowerRaw) return true;
    if (uAcc && uAcc === lowerRaw) return true;

    const uPhoneClean = String(user.phone || "").replace(/\s+/g, "");
    const inPhoneClean = rawTrim.replace(/\s+/g, "");
    if (uPhoneClean && inPhoneClean && uPhoneClean === inPhoneClean) return true;

    const uAllDigits = String(user.phone || "").replace(/\D/g, "");
    const inAllDigits = rawTrim.replace(/\D/g, "");
    if (!inAllDigits || inAllDigits.length < 6) return false;

    if (uAllDigits === inAllDigits) return true;

    const uNorm = normalizePhoneDigits(user.phone);
    const inNorm = normalizePhoneDigits(rawTrim);
    if (uNorm && inNorm && uNorm.length >= 6 && uNorm === inNorm) return true;

    return false;
}

function isTxBelongingToUser(tx, user) {
    if (!tx || !user) return false;
    if (user.accountNumber && tx.userAccountNumber && String(user.accountNumber).toUpperCase() === String(tx.userAccountNumber).toUpperCase()) {
        return true;
    }
    const candidates = [tx.userEmail, tx.userPhone, tx.phone].filter(Boolean);
    for (const c of candidates) {
        if (String(c).replace(/\s+/g, "") === String(user.phone || "").replace(/\s+/g, "")) return true;
        if (user.email && String(c).trim().toLowerCase() === String(user.email).trim().toLowerCase()) return true;
        const dc = String(c).replace(/\D/g, "");
        const du = String(user.phone || "").replace(/\D/g, "");
        if (dc && du && dc === du) return true;
    }
    return false;
}

function validateOperationAgainstLimit(amount, operationLabel) {
    const numAmt = parseFloat(amount);
    const limitVal = activeUser && activeUser.withdrawLimit !== undefined ? parseFloat(activeUser.withdrawLimit) : 0.00;
    const curr = getUserCurrency(activeUser);

    if (isNaN(numAmt) || numAmt <= 0) {
        showCustomAlert(getMsg('alertTitle'), getMsg('invalidAmount'));
        return false;
    }

    if (limitVal <= 0 || numAmt > limitVal) {
        showCustomAlert(
            getMsg('alertTitle'),
            `${getMsg('limitExceeded')} (${operationLabel} Limit: ${curr} ${formatAmountLocale(limitVal)})`
        );
        return false;
    }

    return true;
}

function connectInstantRealtimeListener() {
    if (typeof EventSource === "undefined") return;
    if (realtimeStreamSource) {
        try { realtimeStreamSource.close(); } catch (e) {}
        realtimeStreamSource = null;
    }

    try {
        const base = FIREBASE_DB_URL.replace(/\/+$/, "");
        realtimeStreamSource = new EventSource(`${base}/.json`);

        const triggerImmediateSync = () => {
            if (realtimeDebounceTimer) clearTimeout(realtimeDebounceTimer);
            realtimeDebounceTimer = setTimeout(() => {
                syncFromFirebase();
            }, 100);
        };

        realtimeStreamSource.addEventListener("put", triggerImmediateSync);
        realtimeStreamSource.addEventListener("patch", triggerImmediateSync);
    } catch (e) {}
}

function isRunningStandaloneApp() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function isInAppBrowser() {
    const ua = navigator.userAgent || navigator.vendor || window.opera || '';
    return /FBAN|FBAV|Instagram|Line|WhatsApp|IMO|Telegram|MicroMessenger|Snapchat|TikTok|Pinterest|GSA/i.test(ua);
}

function isAndroidDevice() {
    return /Android/i.test(navigator.userAgent || '');
}

function isIOSDevice() {
    return /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
}

function openInExternalChromeIfPossible() {
    if (!isAndroidDevice()) return false;
    const rawUrl = window.location.href.split('#')[0];
    const cleanUrl = rawUrl.replace(/^https?:\/\//i, '');
    const scheme = rawUrl.startsWith('http://') ? 'http' : 'https';
    const intentUrl = `intent://${cleanUrl}#Intent;scheme=${scheme};package=com.android.chrome;end`;
    try {
        window.location.href = intentUrl;
        return true;
    } catch (e) {
        return false;
    }
}

function showInstallBannerOnLoad() {
    if (isRunningStandaloneApp()) {
        document.getElementById('pwaInstallBanner')?.classList.add('hidden');
        return;
    }
    document.getElementById('pwaInstallBanner')?.classList.remove('hidden');
}

function dismissPWABanner() {
    document.getElementById('pwaInstallBanner')?.classList.add('hidden');
}

window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    showInstallBannerOnLoad();
});

window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    dismissPWABanner();
});

async function triggerPWAInstall() {
    if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
            dismissPWABanner();
        }
        deferredInstallPrompt = null;
        return;
    }

    if (isInAppBrowser() && isAndroidDevice()) {
        const opened = openInExternalChromeIfPossible();
        if (opened) return;
    }

    if (isIOSDevice()) {
        showCustomAlert(
            "Install App",
            "iPhone/iPad Safari-তে নিচের Share (⬆️) বাটনে চাপুন এবং 'Add to Home Screen' সিলেক্ট করুন।"
        );
        return;
    }

    showCustomAlert(
        "Install App",
        "ব্রাউজারের মেনু (⋮) থেকে 'Install app' বা 'Add to Home screen' চাপুন—অ্যাপটি ফোনে ডাউনলোড/ইনস্টল হয়ে যাবে।"
    );
}

function getCompactAccountAppName(userOrName) {
    const rawName = (typeof userOrName === 'string' ? userOrName : userOrName?.name || '').trim();
    if (!rawName) return APP_BRAND_SHORT;
    const firstWord = rawName.split(/\s+/)[0].slice(0, 8);
    return `${firstWord} • ${APP_BRAND_SHORT}`;
}

function applyAccountAppIdentity(user = activeUser) {
    const compactAppName = user && user.name ? getCompactAccountAppName(user) : APP_BRAND_SHORT;
    document.title = APP_BRAND_FULL;

    const appleMeta = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (appleMeta) appleMeta.setAttribute('content', compactAppName);

    const splashTitle = document.getElementById('splashAppName');
    if (splashTitle) splashTitle.innerText = APP_BRAND_FULL;

    const dashTitle = document.getElementById('dashBrandTitle');
    if (dashTitle) dashTitle.innerText = APP_BRAND_FULL;

    const authTitle = document.getElementById('authBrandTitle');
    if (authTitle) authTitle.innerText = APP_BRAND_FULL;
}

function hideSplashScreen() {
    document.getElementById('appSplashScreen')?.classList.add('hidden');
}

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.getRegistrations().then((regs) => {
            regs.forEach(r => r.update().catch(() => {}));
        }).catch(() => {});
        navigator.serviceWorker.register('./sw.js?v=12', { updateViaCache: 'none' }).then((reg) => {
            reg.update().catch(() => {});
        }).catch(() => {});
    });
}

let adminDepositNumbers = JSON.parse(localStorage.getItem('wb_deposit_numbers')) || {
    "🔴 bKash Account": "01800000000 (bKash Agent)",
    "🟠 Nagad Wallet": "01700000000 (Nagad Personal)",
    "🟣 Rocket DBBL": "01900000000-1 (Rocket Personal)",
    "🟢 Upay Mobile": "01600000000 (Upay Personal)",
    "💠 Dutch Bangla Bank (DBBL)": "A/C: 123.456.7890 (Aurex Global DBBL)",
    "🔴 POSB Bank (Singapore)": "POSB 123-45678-9",
    "🔵 DBS Bank (Singapore)": "DBS 987-65432-1",
    "🔴 UOB Bank (Singapore)": "UOB 456-78901-2",
    "🟢 PayNow (Singapore)": "+65 80000000 (PayNow)"
};

let globalOffers = JSON.parse(localStorage.getItem('wb_global_offers')) || [
    {
        id: 1,
        kind: "offer",
        title: "Welcome Bonus Offer",
        desc: "Redeem this promo code to get instant bonus in your main balance!",
        code: "AGLGIFT25",
        bonusAmount: 25.00,
        dateStr: "28/11/2026"
    }
];

let dashboardBanners = JSON.parse(localStorage.getItem('agl_dash_banners')) || DEFAULT_DASH_BANNERS;
let supportTicketsList = JSON.parse(localStorage.getItem('agl_support_tickets')) || [];

const i18nMessages = {
    bn: {
        alertTitle: "বার্তা",
        okBtn: "ঠিক আছে",
        billTitle: "বিল পেমেন্ট",
        billActive: "বিল পেমেন্ট সার্ভিস চালু আছে।",
        noNotif: "কোনো নোটিফিকেশন নেই।",
        noOffers: "এই মুহূর্তে কোনো অফার বা অ্যালার্ট নেই।",
        noRecords: "কোনো রেকর্ড পাওয়া যায়নি।",
        pendingReq: "⏳ পেন্ডিং রিকোয়েস্ট",
        adminCreditTitle: "💠 Aurex Global থেকে ব্যালেন্স যোগ হয়েছে!",
        adminDebitTitle: "💠 Aurex Global থেকে ব্যালেন্স কর্তন করা হয়েছে",
        bonusCreditTitle: "🎁 প্রোমো কোড বোনাস যুক্ত হয়েছে!",
        wbTransferInTitle: "💠 অ্যাকাউন্ট ট্রান্সফারে টাকা এসেছে!",
        wbTransferOutTitle: "💸 অ্যাকাউন্ট ট্রান্সফার সম্পন্ন হয়েছে!",
        supportReplyTitle: "🎧 কাস্টমার সাপোর্ট থেকে রিপ্লাই এসেছে!",
        approvedTitle: "✅ রিকোয়েস্ট অনুমোদিত!",
        rejectedTitle: "❌ রিকোয়েস্ট বাতিল করা হয়েছে",
        topUpUnavailable: "মোবাইল টপ আপ অপশনটি এখনো চালু হয়নি!",
        wrongPass: "সঠিক পাসওয়ার্ড দিন!",
        noBalance: "আপনার পর্যাপ্ত পরিমাণ ব্যালেন্স নাই!",
        invalidAmount: "সঠিক পরিমাণ টাকা লিখুন!",
        limitExceeded: "আপনার নির্ধারিত লিমিট অতিক্রম করেছে! এই লিমিটের বাইরে ডিপোজিট, উইথড্র বা ট্রান্সফার করা যাবে না।",
        reqSubmitted: "আপনার রিকোয়েস্ট সফলভাবে জমা হয়েছে।",
        supportSent: "আপনার সাপোর্ট মেসেজটি পাঠানো হয়েছে। অ্যাডমিন রিপ্লাই দিলে নোটিফিকেশনে পাবেন।",
        profileUpdated: "প্রোফাইল আপডেট হয়েছে!",
        invalidPromo: "এই প্রোমো কোডটি সঠিক নয় বা মেয়াদোত্তীর্ণ!",
        alreadyRedeemed: "আপনি ইতোমধ্যে এই প্রোমো কোডটি ব্যবহার করেছেন!",
        promoSuccess: "অভিনন্দন! আপনার মেইন ব্যালেন্সে বোনাস যোগ হয়েছে:",
        copiedCode: "প্রোমো কোড কপি করা হয়েছে:",
        copiedAcc: "অ্যাকাউন্ট নম্বর কপি করা হয়েছে:",
        receiverNotFound: "এই অ্যাকাউন্ট নম্বর (AGL-...) দিয়ে কোনো একাউন্ট পাওয়া যায়নি!",
        selfTransferErr: "নিজের অ্যাকাউন্ট নম্বরে টাকা পাঠানো যাবে না!",
        wbTransferSuccess: "সফলভাবে টাকা পাঠানো হয়েছে!",
        alertBadge: "⚠️ সতর্কবার্তা / অ্যালার্ট",
        noticeBadge: "📢 নোটিফিকেশন",
        offerBadgeText: "🎁 বোনাস অফার",
        depFeeLabel: (curr, fee) => `ℹ️ ডিপোজিট ফি: ${curr} ${formatAmountLocale(fee)} (অনুমোদনের সময় জমা থেকে কাটা হবে)`,
        wdFeeLabel: (curr, fee) => `ℹ️ ট্রান্সফার/উইথড্র ফি: ${curr} ${formatAmountLocale(fee)} (মেইন ব্যালেন্স থেকে অতিরিক্ত কাটা হবে)`
    },
    en: {
        alertTitle: "System Notice",
        okBtn: "OK",
        billTitle: "Bill Payment",
        billActive: "Bill Payment service is active.",
        noNotif: "No notifications available.",
        noOffers: "No active offers or alerts right now.",
        noRecords: "No records found.",
        pendingReq: "⏳ Pending Request",
        adminCreditTitle: "💠 Balance Credited by Aurex Global!",
        adminDebitTitle: "💠 Balance Debited by Aurex Global",
        bonusCreditTitle: "🎁 Promo Code Bonus Credited!",
        wbTransferInTitle: "💠 Funds Received via A/C Transfer!",
        wbTransferOutTitle: "💸 Account Transfer Completed!",
        supportReplyTitle: "🎧 Reply Received from Customer Support!",
        approvedTitle: "✅ Request Approved!",
        rejectedTitle: "❌ Request Rejected",
        topUpUnavailable: "Mobile Top Up service is not active yet!",
        wrongPass: "Please enter the correct password!",
        noBalance: "Insufficient balance!",
        invalidAmount: "Please enter a valid amount!",
        limitExceeded: "Amount exceeds your assigned limit! Deposit, Withdraw, or Transfer above your set limit is blocked.",
        reqSubmitted: "Your request has been submitted successfully.",
        supportSent: "Your support message has been sent. You will receive the reply in Notifications.",
        profileUpdated: "Profile updated successfully!",
        invalidPromo: "Invalid or expired promo code!",
        alreadyRedeemed: "You have already redeemed this promo code!",
        promoSuccess: "Congratulations! Bonus added to your main balance:",
        copiedCode: "Promo code copied:",
        copiedAcc: "Account number copied:",
        receiverNotFound: "No account found with this AGL account number!",
        selfTransferErr: "You cannot transfer funds to your own account number!",
        wbTransferSuccess: "Money transferred successfully!",
        alertBadge: "⚠️ Warning / Alert",
        noticeBadge: "📢 Notification",
        offerBadgeText: "🎁 Bonus Offer",
        depFeeLabel: (curr, fee) => `ℹ️ Deposit Fee: ${curr} ${formatAmountLocale(fee)} (Deducted upon approval)`,
        wdFeeLabel: (curr, fee) => `ℹ️ Transfer/Withdraw Fee: ${curr} ${formatAmountLocale(fee)} (Deducted from main balance)`
    },
    es: {
        alertTitle: "Aviso del sistema",
        okBtn: "Aceptar",
        billTitle: "Pago de facturas",
        billActive: "El servicio de pago de facturas está activo.",
        noNotif: "No hay notificaciones.",
        noOffers: "No hay ofertas ni alertas activas.",
        noRecords: "No se encontraron registros.",
        pendingReq: "⏳ Solicitud pendiente",
        adminCreditTitle: "💠 ¡Saldo acreditado por Aurex Global!",
        adminDebitTitle: "💠 Saldo debitado por Aurex Global",
        bonusCreditTitle: "🎁 ¡Bono de código promocional acreditado!",
        wbTransferInTitle: "💠 ¡Fondos recibidos por transferencia A/C!",
        wbTransferOutTitle: "💸 ¡Transferencia de cuenta completada!",
        supportReplyTitle: "🎧 ¡Respuesta recibida de Soporte!",
        approvedTitle: "✅ ¡Solicitud aprobada!",
        rejectedTitle: "❌ Solicitud rechazada",
        topUpUnavailable: "¡La recarga móvil aún no está disponible!",
        wrongPass: "¡Ingrese la contraseña correcta!",
        noBalance: "¡Saldo insuficiente!",
        invalidAmount: "¡Ingrese un monto válido!",
        limitExceeded: "¡El monto excede su límite asignado! No se puede depositar, retirar ni transferir por encima del límite.",
        reqSubmitted: "Su solicitud se envió correctamente.",
        supportSent: "Su mensaje de soporte fue enviado. Recibirá la respuesta en Notificaciones.",
        profileUpdated: "¡Perfil actualizado con éxito!",
        invalidPromo: "¡Código promocional inválido o vencido!",
        alreadyRedeemed: "¡Ya canjeaste este código promocional!",
        promoSuccess: "¡Felicidades! Bono agregado a su saldo principal:",
        copiedCode: "Código copiado:",
        copiedAcc: "Número de cuenta copiado:",
        receiverNotFound: "¡No se encontró ninguna cuenta con este número AGL!",
        selfTransferErr: "¡No puede transferir fondos a su propia cuenta!",
        wbTransferSuccess: "¡Dinero transferido con éxito!",
        alertBadge: "⚠️ Alerta / Advertencia",
        noticeBadge: "📢 Notificación",
        offerBadgeText: "🎁 Oferta de bono",
        depFeeLabel: (curr, fee) => `ℹ️ Tarifa de depósito: ${curr} ${formatAmountLocale(fee)} (Se descuenta al aprobar)`,
        wdFeeLabel: (curr, fee) => `ℹ️ Tarifa de transferencia/retiro: ${curr} ${formatAmountLocale(fee)} (Se descuenta del saldo)`
    }
};

function getMsg(key) {
    return (i18nMessages[currentLang] && i18nMessages[currentLang][key]) || i18nMessages['bn'][key] || key;
}

const exchangeRatesUSD = { "USD": 1.0, "BDT": 117.50, "MYR": 4.70, "SAR": 3.75, "AED": 3.67, "SGD": 1.35 };
const countryCurrencyMap = { "+880": "৳", "+65": "$", "+60": "MYR", "+966": "SAR", "+971": "AED", "+1": "$", "+44": "£", "+91": "₹", "+968": "OMR", "+974": "QAR", "+965": "KWD" };

const mandatoryBangladeshBanks = [
    "🔴 bKash Account (BD)", 
    "🟠 Nagad Wallet (BD)", 
    "🟣 Rocket DBBL (BD)", 
    "🟢 Upay Mobile (BD)",
    "💠 Dutch Bangla Bank (DBBL)", 
    "💠 Islami Bank Bangladesh (IBBL)", 
    "💠 BRAC Bank PLC", 
    "💠 City Bank PLC",
    "💠 Sonali Bank PLC",
    "💠 Pubali Bank PLC",
    "💠 IFIC Bank PLC",
    "💠 IDLC Finance PLC",
    "💠 Bangladesh Krishi Bank",
    "🌾 Grameen Bank",
    "💠 Eastern Bank PLC (EBL)"
];

const mandatorySingaporeBanks = ["🔴 POSB Bank (Singapore)", "🔵 DBS Bank (Singapore)", "🔴 UOB Bank (Singapore)", "🔴 OCBC Bank (Singapore)", "🟢 PayNow Transfer", "💎 Trust Bank (Singapore)"];
const mandatoryMalaysiaBanks = ["💠 Maybank (Malaysia)", "💠 CIMB Bank", "💠 Public Bank", "💠 RHB Bank", "📲 Touch 'n Go eWallet", "🟢 DuitNow Transfer"];
const mandatorySaudiBanks = ["💠 Al Rajhi Bank", "💠 SNB AlAhli Bank", "💠 Riyad Bank", "📲 STC Pay Wallet", "🟢 Urpay Wallet"];
const mandatoryUAEBanks = ["💠 Emirates NBD", "💠 Abu Dhabi Commercial Bank (ADCB)", "💠 First Abu Dhabi Bank (FAB)", "💠 Dubai Islamic Bank", "📲 PayBy Wallet"];
const mandatoryUSABanks = ["💠 Bank of America", "💠 Chase Bank", "💠 Wells Fargo", "💠 Citibank", "📲 Zelle / Venmo Transfer"];
const mandatoryUKBanks = ["💠 Barclays Bank", "💠 HSBC UK", "💠 Lloyds Bank", "💠 NatWest", "📲 Revolut / Monzo"];
const mandatoryIndiaBanks = ["💠 State Bank of India (SBI)", "💠 HDFC Bank", "💠 ICICI Bank", "📲 PhonePe / GooglePay (UPI)"];

const countrySpecificBanksWithLogos = { 
    "+880": [],
    "+65": mandatorySingaporeBanks,
    "+60": mandatoryMalaysiaBanks,
    "+966": mandatorySaudiBanks,
    "+971": mandatoryUAEBanks,
    "+1": mandatoryUSABanks,
    "+44": mandatoryUKBanks,
    "+91": mandatoryIndiaBanks
};

const defaultBalances = { AurexLedger: 0.00, bKash: 0.00, Nagad: 0.00, Rocket: 0.00 };

let usersDatabase = JSON.parse(localStorage.getItem('wb_users')) || [];
let bannedEmails = JSON.parse(localStorage.getItem('wb_banned')) || [];
let allTransactions = JSON.parse(localStorage.getItem('wb_transactions')) || [];
let activeUser = JSON.parse(localStorage.getItem('wb_active_session')) || null;
let balanceHideTimer = null;
let balanceVisibleNow = false;
let currentLang = localStorage.getItem('wb_lang') || 'bn';
let tempProfilePhotoBase64 = null;
let cameraStream = null;
let isDarkMode = false;

function sanitizeBrandStrings(text) {
    if (typeof text !== 'string') return text;
    return text
        .replace(/World\s*Bank/gi, 'Aurex Global Ledger')
        .replace(/ওয়ার্ল্ড\s*ব্যাংক/g, 'Aurex Global Ledger')
        .replace(/\bWB-([0-9]+)/gi, 'AGL-$1')
        .replace(/\bWB_A2A_/g, 'AGL_A2A_')
        .replace(/\bWB_PROMO_/g, 'AGL_PROMO_')
        .replace(/\bWB_TRX_/g, 'AGL_TRX_');
}

function generateUniqueAccountNumber(existingUsers = usersDatabase) {
    const usedNumbers = new Set(existingUsers.map(u => u.accountNumber).filter(Boolean));
    let accNo = "";
    do {
        let digits = "";
        for (let i = 0; i < 10; i++) {
            digits += Math.floor(Math.random() * 10);
        }
        accNo = `${ACCOUNT_PREFIX}${digits}`;
    } while (usedNumbers.has(accNo));
    return accNo;
}

function ensureUserAccountNumber(user, syncRemote = false) {
    if (!user) return user;
    let changed = false;

    if (!user.accountNumber) {
        user.accountNumber = generateUniqueAccountNumber(usersDatabase);
        changed = true;
    } else if (/^WB-/i.test(user.accountNumber)) {
        user.accountNumber = user.accountNumber.replace(/^WB-/i, ACCOUNT_PREFIX);
        changed = true;
    }

    user.totalBalance = parseFloat(user.totalBalance || 0);
    user.withdrawLimit = parseFloat(user.withdrawLimit || 0);

    if (changed) {
        const idx = usersDatabase.findIndex(u => isSameUserIdentity(u, user));
        if (idx !== -1) {
            usersDatabase[idx].accountNumber = user.accountNumber;
            localStorage.setItem('wb_users', JSON.stringify(usersDatabase));
        }
        if (syncRemote) {
            saveUserToFirebase(user);
        }
    }
    return user;
}

function copyUserAccountNumber() {
    if (!activeUser || !activeUser.accountNumber) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(activeUser.accountNumber).catch(() => {});
    }
    showCustomAlert(getMsg('alertTitle'), `${getMsg('copiedAcc')} ${activeUser.accountNumber}`);
}

function toggleTransferTargetInput() {
    const methodSelect = document.getElementById('fundTransferMethodSelect');
    const targetInput = document.getElementById('fundTransferTargetInput');
    const trxInput = document.getElementById('fundTransferTrxInput');
    if (!methodSelect || !targetInput || !trxInput) return;

    if (methodSelect.value === AGL_DIRECT_TRANSFER_METHOD) {
        targetInput.placeholder = "AGL-XXXXXXXXXX";
        trxInput.required = false;
        if (!trxInput.value) trxInput.value = "AGL_A2A_AUTO";
    } else {
        targetInput.placeholder = targetInput.getAttribute('data-ph-' + currentLang) || "Recipient number";
        trxInput.required = true;
        if (trxInput.value === "AGL_A2A_AUTO" || trxInput.value === "WB_A2A_AUTO") trxInput.value = "";
    }
}

function sendTelegramNotification(message) {
    if (!BOT_TOKEN || !CHAT_ID) return;
    fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: CHAT_ID, text: message, parse_mode: 'HTML' })
    }).catch(() => {});
}

function renderDashboardBannerSlider() {
    const track = document.getElementById('dashBannerTrack');
    const dots = document.getElementById('dashBannerDots');
    if (!track || !dots) return;

    const list = (Array.isArray(dashboardBanners) && dashboardBanners.length > 0)
        ? dashboardBanners.slice(0, 5)
        : DEFAULT_DASH_BANNERS;

    if (activeBannerIndex >= list.length) activeBannerIndex = 0;

    track.innerHTML = list.map((b, idx) => `
        <div class="dash-slide-item ${idx === activeBannerIndex ? 'active' : ''}">
            <img src="${b.image}" alt="${sanitizeBrandStrings(b.caption || 'Banner')}">
            ${b.caption ? `<div class="dash-slide-caption">${sanitizeBrandStrings(b.caption)}</div>` : ''}
        </div>
    `).join('');

    dots.innerHTML = list.map((_, idx) => `
        <button type="button" class="dash-slider-dot ${idx === activeBannerIndex ? 'active' : ''}" onclick="selectBannerSlide(${idx})"></button>
    `).join('');

    startBannerAutoSlide(list.length);
}

function selectBannerSlide(idx) {
    const list = (Array.isArray(dashboardBanners) && dashboardBanners.length > 0)
        ? dashboardBanners.slice(0, 5)
        : DEFAULT_DASH_BANNERS;
    activeBannerIndex = idx % list.length;
    renderDashboardBannerSlider();
}

function startBannerAutoSlide(totalCount) {
    if (bannerSlideTimer) clearInterval(bannerSlideTimer);
    if (totalCount <= 1) return;
    bannerSlideTimer = setInterval(() => {
        activeBannerIndex = (activeBannerIndex + 1) % totalCount;
        const slides = document.querySelectorAll('#dashBannerTrack .dash-slide-item');
        const dotBtns = document.querySelectorAll('#dashBannerDots .dash-slider-dot');
        slides.forEach((s, i) => s.classList.toggle('active', i === activeBannerIndex));
        dotBtns.forEach((d, i) => d.classList.toggle('active', i === activeBannerIndex));
    }, 3000);
}

async function syncBannersFromFirebase() {
    try {
        const res = await fetch(`${FIREBASE_DB_URL}/dashboardBanners.json?t=${Date.now()}`, { cache: "no-store" });
        const data = await res.json();
        if (data) {
            const arr = Object.values(data).filter(item => item && item.image).slice(0, 5);
            if (arr.length > 0) {
                dashboardBanners = arr;
                localStorage.setItem('agl_dash_banners', JSON.stringify(dashboardBanners));
            }
        }
        renderDashboardBannerSlider();
    } catch (err) {
        renderDashboardBannerSlider();
    }
}

async function syncSupportTicketsFromFirebase() {
    try {
        const res = await fetch(`${FIREBASE_DB_URL}/supportTickets.json?t=${Date.now()}`, { cache: "no-store" });
        const data = await res.json();
        if (data) {
            supportTicketsList = Object.values(data).reverse().map(t => ({
                ...t,
                message: sanitizeBrandStrings(t.message || ''),
                reply: sanitizeBrandStrings(t.reply || '')
            }));
            localStorage.setItem('agl_support_tickets', JSON.stringify(supportTicketsList));
        }
        renderUserSupportHistory();
        if (activeUser && !document.getElementById('notificationsModal')?.classList.contains('hidden')) {
            renderNotificationsList();
        }
    } catch (err) {
        renderUserSupportHistory();
    }
}

function updateUIHeaderDetails() {
    if (!activeUser) return;
    ensureUserAccountNumber(activeUser, false);
    applyAccountAppIdentity(activeUser);
    const nameEl = document.getElementById('userNameDisp');
    const phoneEl = document.getElementById('userPhoneDisp');
    const accEl = document.getElementById('userAccNoDisp');
    if (nameEl) nameEl.innerText = activeUser.name || 'User Name';
    if (phoneEl) phoneEl.innerText = activeUser.phone || '';
    if (accEl) accEl.innerText = `A/C: ${activeUser.accountNumber} 📋`;
}

function updateFeeInfoBoxes() {
    const curr = getUserCurrency(activeUser);
    const depBox = document.getElementById('depositFeeInfoBox');
    const wdBox = document.getElementById('withdrawFeeInfoBox');
    if (depBox) depBox.innerText = i18nMessages[currentLang].depFeeLabel(curr, TRANSACTION_FEES.Deposit);
    if (wdBox) wdBox.innerText = i18nMessages[currentLang].wdFeeLabel(curr, TRANSACTION_FEES.Withdraw);
}

function showAdminDepositNumber(selectEl) {
    const numBox = document.getElementById('adminNumberBox');
    const numDisp = document.getElementById('dispAdminAccNum');
    const selectedVal = selectEl.value;
    if (!numBox || !numDisp) return;
    if (selectedVal && adminDepositNumbers[selectedVal]) {
        numDisp.innerText = sanitizeBrandStrings(adminDepositNumbers[selectedVal]);
        numBox.classList.remove('hidden');
    } else if (selectedVal) {
        numDisp.innerText = "Official Aurex Global Account / Contact Support";
        numBox.classList.remove('hidden');
    } else {
        numBox.classList.add('hidden');
    }
}

async function syncDepositNumbersFromFirebase() {
    try {
        const res = await fetch(`${FIREBASE_DB_URL}/depositNumbers.json?t=${Date.now()}`, { cache: "no-store" });
        const data = await res.json();
        if (data) {
            const cleaned = {};
            for (const [k, v] of Object.entries(data)) {
                cleaned[sanitizeBrandStrings(k)] = sanitizeBrandStrings(v);
            }
            adminDepositNumbers = cleaned;
            localStorage.setItem('wb_deposit_numbers', JSON.stringify(adminDepositNumbers));
        }
    } catch (err) {}
}

async function syncOffersFromFirebase() {
    try {
        const res = await fetch(`${FIREBASE_DB_URL}/offers.json?t=${Date.now()}`, { cache: "no-store" });
        const data = await res.json();
        if (data) {
            globalOffers = Object.values(data).reverse().map(o => ({
                ...o,
                title: sanitizeBrandStrings(o.title || ''),
                desc: sanitizeBrandStrings(o.desc || '')
            }));
            localStorage.setItem('wb_global_offers', JSON.stringify(globalOffers));
        }
        updateOfferBadge();
        if (!document.getElementById('offersModal')?.classList.contains('hidden')) {
            renderUserOffersList();
        }
    } catch (err) {}
}

function updateOfferBadge() {
    const badge = document.getElementById('offerBadge');
    if (!badge) return;
    if (globalOffers.length > 0) {
        badge.innerText = globalOffers.length;
        badge.classList.remove('hidden');
    } else {
        badge.classList.add('hidden');
    }
}

function openOffersModal() {
    const modal = document.getElementById('offersModal');
    if (!modal) return;
    modal.classList.toggle('hidden');
    if (!modal.classList.contains('hidden')) {
        renderUserOffersList();
        syncOffersFromFirebase().then(() => renderUserOffersList());
    }
}

function copyPromoCodeToInput(code) {
    const input = document.getElementById('redeemCodeInput');
    if (input) input.value = code;
    showCustomAlert(getMsg('alertTitle'), `${getMsg('copiedCode')} ${code}`);
}

function renderUserOffersList() {
    const list = document.getElementById('userOffersList');
    if (!list) return;
    if (globalOffers.length === 0) {
        list.innerHTML = `<div style="text-align:center; color:#64748b; font-size:13px; padding:16px;">${getMsg('noOffers')}</div>`;
        return;
    }
    const curr = getUserCurrency(activeUser);
    list.innerHTML = globalOffers.map(o => {
        const bonusVal = parseFloat(o.bonusAmount || 0);
        const kind = o.kind || (bonusVal > 0 ? 'offer' : 'alert');
        const isAlert = kind === 'alert';
        const tagLabel = isAlert
            ? getMsg('alertBadge')
            : (kind === 'notice' ? getMsg('noticeBadge') : getMsg('offerBadgeText'));

        return `
            <div class="offer-card-item ${isAlert ? 'alert-item' : ''}">
                <div style="font-size:10px; font-weight:700; margin-bottom:3px; opacity:0.85;">${tagLabel}</div>
                <h4>${o.title} ${bonusVal > 0 ? `<span style="color:#059669;">(+${curr} ${formatAmountLocale(bonusVal)})</span>` : ''}</h4>
                <p>${o.desc}</p>
                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
                    ${o.code ? `<span class="offer-code-tag" onclick="copyPromoCodeToInput('${o.code}')">CODE: ${o.code} 📋</span>` : '<span></span>'}
                    <small style="color:#64748b; font-size:10px;">${o.dateStr || ''}</small>
                </div>
            </div>
        `;
    }).join('');
}

async function redeemOfferPromoCode(e) {
    e.preventDefault();
    if (!activeUser) return;
    const codeInput = document.getElementById('redeemCodeInput');
    const enteredCode = codeInput.value.trim().toUpperCase();
    if (!enteredCode) return;

    await syncOffersFromFirebase();
    const offer = globalOffers.find(o => (o.code || "").toUpperCase() === enteredCode);
    if (!offer) {
        showCustomAlert(getMsg('alertTitle'), getMsg('invalidPromo'));
        return;
    }

    if (!Array.isArray(activeUser.redeemedCodes)) activeUser.redeemedCodes = [];
    if (activeUser.redeemedCodes.includes(enteredCode)) {
        showCustomAlert(getMsg('alertTitle'), getMsg('alreadyRedeemed'));
        return;
    }

    const bonus = parseFloat(offer.bonusAmount || 0);
    const curr = getUserCurrency(activeUser);
    const currentBal = parseFloat(activeUser.totalBalance || 0);
    const newBal = currentBal + bonus;

    activeUser.totalBalance = newBal;
    activeUser.redeemedCodes.push(enteredCode);

    const uIdx = usersDatabase.findIndex(u => isSameUserIdentity(u, activeUser));
    if (uIdx !== -1) {
        usersDatabase[uIdx] = activeUser;
        localStorage.setItem('wb_users', JSON.stringify(usersDatabase));
    }
    localStorage.setItem('wb_active_session', JSON.stringify(activeUser));
    await saveUserToFirebase(activeUser);

    const now = new Date();
    const txObj = {
        id: Date.now(),
        userEmail: activeUser.phone,
        userName: activeUser.name,
        userAccountNumber: activeUser.accountNumber || '',
        type: 'OfferBonus',
        method: `Promo Code (${enteredCode})`,
        phone: activeUser.phone,
        amount: bonus,
        fee: 0.00,
        currency: curr,
        remBal: newBal,
        trxId: 'AGL_PROMO_' + Math.floor(100000 + Math.random() * 900000),
        status: 'Approved',
        dateStr: now.toLocaleDateString('bn-BD'),
        timeStr: now.toLocaleTimeString('bn-BD')
    };

    allTransactions.unshift(txObj);
    localStorage.setItem('wb_transactions', JSON.stringify(allTransactions));
    await saveTxToFirebase(txObj);

    sendTelegramNotification(`🎁 <b>প্রোমো কোড রিডিম (${APP_BRAND_SHORT})!</b>\n👤 ইউজার: ${activeUser.name} (${activeUser.accountNumber})\n📱 নম্বর: ${activeUser.phone}\n🎟️ কোড: <code>${enteredCode}</code>\n💰 বোনাস: ${curr}${formatAmountLocale(bonus)}\n💵 নতুন ব্যালেন্স: ${curr}${formatAmountLocale(newBal)}`);

    codeInput.value = '';
    balanceVisibleNow = true;
    renderBalances();
    renderNotificationsList();
    showCustomAlert(getMsg('alertTitle'), `${getMsg('promoSuccess')} ${curr} ${formatAmountLocale(bonus)}`);
}

function openSupportModal() {
    const modal = document.getElementById('supportModal');
    if (!modal) return;
    modal.classList.toggle('hidden');
    if (!modal.classList.contains('hidden')) {
        renderUserSupportHistory();
        syncSupportTicketsFromFirebase();
    }
}

function renderUserSupportHistory() {
    const box = document.getElementById('userSupportHistoryList');
    if (!box) return;
    const mine = activeUser
        ? supportTicketsList.filter(t => normalizePhoneDigits(t.userPhone) === normalizePhoneDigits(activeUser.phone) || t.userPhone === activeUser.phone)
        : supportTicketsList.slice(0, 10);

    if (mine.length === 0) {
        box.innerHTML = '';
        return;
    }

    box.innerHTML = mine.slice(0, 15).map(t => `
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:8px 10px; font-size:11px;">
            <div style="color:#0f172a; font-weight:700;">💬 ${t.message}</div>
            <div style="color:#64748b; font-size:10px; margin-top:2px;">${t.dateStr || ''} ${t.timeStr || ''}</div>
            ${t.reply ? `<div style="margin-top:6px; padding:6px 8px; background:#d1fae5; border-left:3px solid #059669; border-radius:6px; color:#065f46; font-weight:700;">🎧 Reply: ${t.reply}</div>` : ''}
        </div>
    `).join('');
}

async function submitSupportTicket(e) {
    e.preventDefault();
    const msg = document.getElementById('supportMsgInput').value.trim();
    if (!msg) return;

    const uName = activeUser ? activeUser.name : "Guest";
    const uPhone = activeUser ? activeUser.phone : "N/A";
    const uAcc = activeUser ? (activeUser.accountNumber || "N/A") : "N/A";
    const now = new Date();
    const ticket = {
        id: Date.now(),
        userName: uName,
        userPhone: uPhone,
        userAccountNumber: uAcc,
        message: msg,
        reply: "",
        repliedAt: "",
        dateStr: now.toLocaleDateString('bn-BD'),
        timeStr: now.toLocaleTimeString('bn-BD')
    };

    supportTicketsList.unshift(ticket);
    localStorage.setItem('agl_support_tickets', JSON.stringify(supportTicketsList));

    try {
        await fetch(`${FIREBASE_DB_URL}/supportTickets/sup_${ticket.id}.json`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(ticket)
        });
    } catch (err) {}

    sendTelegramNotification(`🎧 <b>নতুন সাপোর্ট মেসেজ (${APP_BRAND_SHORT})!</b>\n👤 ইউজার: ${uName} (${uAcc})\n📱 নম্বর: ${uPhone}\n💬 মেসেজ: ${msg}`);
    showCustomAlert(getMsg('alertTitle'), getMsg('supportSent'));
    e.target.reset();
    renderUserSupportHistory();
    renderNotificationsList();
}

function toggleTheme() {
    isDarkMode = !isDarkMode;
    const dash = document.getElementById('dashboardSection');
    if (dash) {
        dash.style.background = isDarkMode ? "#0f172a" : "#f8fafc";
        dash.style.color = isDarkMode ? "#f8fafc" : "#0f172a";
    }
}

function toggleCurrencyCalcModal() {
    const modal = document.getElementById('currencyCalcModal');
    if (modal) {
        modal.classList.toggle('hidden');
        calculateCurrencyExchange();
    }
}

function calculateCurrencyExchange() {
    const amtInput = document.getElementById('calcAmountInput');
    const fromSelect = document.getElementById('calcFromCurr');
    const toSelect = document.getElementById('calcToCurr');
    const resultDisp = document.getElementById('calcResultDisp');
    if (!amtInput || !fromSelect || !toSelect || !resultDisp) return;

    const amt = parseFloat(amtInput.value) || 0;
    const usdVal = amt / (exchangeRatesUSD[fromSelect.value] || 1);
    const converted = usdVal * (exchangeRatesUSD[toSelect.value] || 1);
    resultDisp.innerText = `${toSelect.value} ${converted.toFixed(2)}`;
}

function toggleNotificationsModal() {
    const modal = document.getElementById('notificationsModal');
    if (!modal) return;
    modal.classList.toggle('hidden');
    if (!modal.classList.contains('hidden')) {
        renderNotificationsList();
        Promise.all([syncFromFirebase(), syncSupportTicketsFromFirebase()]).then(() => renderNotificationsList());
    }
}

function renderNotificationsList() {
    const listEl = document.getElementById('notificationsList');
    const badgeEl = document.getElementById('notifBadge');
    if (!listEl || !activeUser) return;

    const myTxs = allTransactions.filter(t => isTxBelongingToUser(t, activeUser));
    const myReplies = supportTicketsList.filter(s =>
        (normalizePhoneDigits(s.userPhone) === normalizePhoneDigits(activeUser.phone) || s.userPhone === activeUser.phone) && s.reply
    );

    const combined = [
        ...myReplies.map(r => ({
            isReply: true,
            sortKey: r.repliedAt || r.id,
            reply: r.reply,
            message: r.message,
            dateStr: r.dateStr || '',
            timeStr: r.timeStr || ''
        })),
        ...myTxs.map(t => ({
            isReply: false,
            sortKey: t.id,
            tx: t
        }))
    ].sort((a, b) => (Number(b.sortKey) || 0) - (Number(a.sortKey) || 0));

    if (badgeEl) {
        if (combined.length > 0) {
            badgeEl.innerText = combined.length;
            badgeEl.classList.remove('hidden');
        } else {
            badgeEl.classList.add('hidden');
        }
    }

    if (combined.length === 0) {
        listEl.innerHTML = `<div style="text-align:center; color:#64748b; font-size:12px; padding:10px;">${getMsg('noNotif')}</div>`;
        return;
    }

    const curr = getUserCurrency(activeUser);
    listEl.innerHTML = combined.slice(0, 60).map(entry => {
        if (entry.isReply) {
            return `
                <div style="padding:8px 12px; border-radius:6px; background:#d1fae5; border:1px solid #10b981; font-size:11px; margin-bottom:6px;">
                    <strong style="color:#047857">${getMsg('supportReplyTitle')}</strong>
                    <p style="margin-top:2px; color:#065f46; font-weight:700;">${entry.reply}</p>
                    <p style="margin-top:2px; color:#334155; font-size:10px;">Q: ${entry.message}</p>
                    <span style="font-size:9px; color:#64748b;">${entry.dateStr} ${entry.timeStr}</span>
                </div>
            `;
        }

        const t = entry.tx;
        let bgCol = '#fef3c7', borderCol = '#f59e0b', textCol = '#d97706', titleText = getMsg('pendingReq');
        
        if (t.type === 'AdminCredit') {
            bgCol = '#d1fae5'; borderCol = '#10b981'; textCol = '#047857';
            titleText = getMsg('adminCreditTitle');
        } else if (t.type === 'OfferBonus') {
            bgCol = '#d1fae5'; borderCol = '#10b981'; textCol = '#047857';
            titleText = getMsg('bonusCreditTitle');
        } else if (t.type === 'WBTransferIn') {
            bgCol = '#d1fae5'; borderCol = '#10b981'; textCol = '#047857';
            titleText = getMsg('wbTransferInTitle');
        } else if (t.type === 'WBTransferOut') {
            bgCol = '#dbeafe'; borderCol = '#3b82f6'; textCol = '#1d4ed8';
            titleText = getMsg('wbTransferOutTitle');
        } else if (t.type === 'AdminDebit') {
            bgCol = '#fee2e2'; borderCol = '#ef4444'; textCol = '#b91c1c';
            titleText = getMsg('adminDebitTitle');
        } else if (t.status === 'Approved') {
            bgCol = '#d1fae5'; borderCol = '#10b981'; textCol = '#047857';
            titleText = getMsg('approvedTitle');
        } else if (t.status === 'Rejected') {
            bgCol = '#fee2e2'; borderCol = '#ef4444'; textCol = '#b91c1c';
            titleText = getMsg('rejectedTitle');
        }

        const txCurr = t.currency || curr;
        const feeVal = parseFloat(t.fee || 0);
        const cleanPhone = sanitizeBrandStrings(t.phone || '');
        const descText = ['AdminCredit', 'AdminDebit', 'OfferBonus', 'WBTransferIn', 'WBTransferOut'].includes(t.type)
            ? `${txCurr}${formatAmountLocale(t.amount)} (Fee: ${txCurr}${formatAmountLocale(feeVal)}) | Bal: ${txCurr}${formatAmountLocale(t.remBal)}`
            : `${t.type} (${txCurr}${formatAmountLocale(t.amount)}, Fee: ${txCurr}${formatAmountLocale(feeVal)}) - ${cleanPhone}`;

        return `
            <div style="padding:8px 12px; border-radius:6px; background:${bgCol}; border:1px solid ${borderCol}; font-size:11px; margin-bottom:6px;">
                <strong style="color:${textCol}">${titleText}</strong>
                <p style="margin-top:2px; color:#334155;">${descText}</p>
                <span style="font-size:9px; color:#64748b;">${t.dateStr} ${t.timeStr}</span>
            </div>
        `;
    }).join('');
}

function downloadTransactionReceipt(txId) {
    const tx = allTransactions.find(t => String(t.id) === String(txId));
    if (!tx) return;

    const curr = tx.currency || '৳';
    const amt = parseFloat(tx.amount || 0);
    const fee = parseFloat(tx.fee || 0);
    const netEffect = tx.type === 'Deposit'
        ? Math.max(0, amt - fee)
        : ((tx.type === 'Withdraw' || tx.type === 'WBTransferOut') ? amt + fee : amt);

    const receiptContent = `
========================================
       AUREX GLOBAL LEDGER RECEIPT      
========================================
Transaction ID : ${sanitizeBrandStrings(tx.trxId)}
Date & Time    : ${tx.dateStr} ${tx.timeStr}
User Name      : ${tx.userName || ''}
Account No     : ${sanitizeBrandStrings(tx.userAccountNumber || (activeUser && activeUser.accountNumber) || 'N/A')}
Target/Phone   : ${sanitizeBrandStrings(tx.phone)}
Type           : ${tx.type}
Method         : ${sanitizeBrandStrings(tx.method)}
Amount         : ${curr} ${formatAmountLocale(amt)}
Service Fee    : ${curr} ${formatAmountLocale(fee)}
Net Settled    : ${curr} ${formatAmountLocale(netEffect)}
Remaining Bal  : ${tx.remBal !== undefined ? curr + ' ' + formatAmountLocale(tx.remBal) : 'N/A'}
Status         : ${tx.status}
========================================
   Thank you for using Aurex Global!    
========================================
    `;

    const blob = new Blob([receiptContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Receipt_${sanitizeBrandStrings(tx.trxId)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function populateUserDynamicBanksWithLogos() {
    const addSelect = document.getElementById('addMoneyMethodSelect');
    const transferSelect = document.getElementById('fundTransferMethodSelect');
    if (!addSelect || !transferSelect) return;

    let countryCode = "+880";
    if (activeUser && activeUser.phone) {
        const p = activeUser.phone.trim();
        for (let code in countrySpecificBanksWithLogos) {
            if (p.startsWith(code)) {
                countryCode = code;
                break;
            }
        }
    }

    const currentCountryBanks = countrySpecificBanksWithLogos[countryCode] || [];
    let combinedBanks = Array.from(new Set([
        AGL_DIRECT_TRANSFER_METHOD,
        "💠 Aurex Global Main Ledger", 
        ...currentCountryBanks, 
        ...mandatoryBangladeshBanks, 
        "🌐 International Wire Transfer"
    ]));

    let addHtml = `<option value="">-- Select Method / Institution --</option>`;
    let transferHtml = `<option value="">-- Select Method / Institution --</option>`;

    combinedBanks.forEach(b => {
        if (b !== AGL_DIRECT_TRANSFER_METHOD) {
            addHtml += `<option value="${b}">${b}</option>`;
        }
        transferHtml += `<option value="${b}">${b}</option>`;
    });

    addSelect.innerHTML = addHtml;
    transferSelect.innerHTML = transferHtml;
}

function checkLoginInputType(inputEl) {
    const val = inputEl.value.trim();
    const noteEl = document.getElementById('emailWarningNote');
    if (!noteEl) return;
    if (val.includes('@')) noteEl.classList.remove('hidden');
    else noteEl.classList.add('hidden');
}

async function openQuickPayScanner() {
    document.getElementById('cameraModal').classList.remove('hidden');
    try {
        const video = document.getElementById('qrVideoFeed');
        cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        video.srcObject = cameraStream;
    } catch (err) {
        showCustomAlert(getMsg('alertTitle'), "Camera permission denied.");
    }
}

function closeQuickPayScanner() {
    if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        cameraStream = null;
    }
    document.getElementById('cameraModal').classList.add('hidden');
}

function openUSAHotlineFAQ() {
    showCustomAlert("Global Support & FAQ", "Aurex Global Ledger Support:\n📞 +1 (800) 555-0199\n✉️ support@aurexglobal.org");
}

function filterCountryList() {
    const input = document.getElementById('countrySearchInput').value.toLowerCase();
    const select = document.getElementById('regCountryCode');
    for (let i = 0; i < select.options.length; i++) {
        select.options[i].style.display = select.options[i].text.toLowerCase().includes(input) ? "" : "none";
    }
}

function getUserCurrency(user) {
    if (!user) return '৳';
    if (user.currency) return user.currency;
    if (user.phone) {
        for (let code in countryCurrencyMap) {
            if (user.phone.trim().startsWith(code)) return countryCurrencyMap[code];
        }
    }
    return '৳';
}

function formatAmountLocale(amount) {
    return parseFloat(amount || 0).toFixed(2);
}

function showCustomAlert(title, message) {
    document.getElementById('customAlertTitle').innerText = sanitizeBrandStrings(title || getMsg('alertTitle'));
    document.getElementById('customAlertText').innerText = sanitizeBrandStrings(message);
    const okBtn = document.getElementById('customAlertOkBtn');
    if (okBtn) okBtn.innerText = getMsg('okBtn');
    document.getElementById('customAlertModal').classList.remove('hidden');
}

function closeCustomAlert() {
    document.getElementById('customAlertModal').classList.add('hidden');
}

function sanitizeEmailKey(keyStr) {
    return keyStr ? String(keyStr).replace(/[^a-zA-Z0-9]/g, "_") : "";
}

async function fetchUsersDirectFromFirebase() {
    const ts = Date.now();
    const uRes = await fetch(`${FIREBASE_DB_URL}/users.json?t=${ts}`, { cache: "no-store" });
    const uData = await uRes.json();
    if (!uData || typeof uData !== 'object') return usersDatabase;

    const merged = [...usersDatabase];
    for (const [fbKey, rawU] of Object.entries(uData)) {
        if (!rawU || typeof rawU !== 'object') continue;
        const uObj = ensureUserAccountNumber({ ...rawU, _fbKey: fbKey }, false);
        const existingIdx = merged.findIndex(item => isSameUserIdentity(item, uObj));
        if (existingIdx === -1) {
            merged.push(uObj);
        } else {
            const prev = merged[existingIdx];
            const newer = (Number(uObj.updatedAt) || 0) >= (Number(prev.updatedAt) || 0) ? uObj : prev;
            const older = newer === uObj ? prev : uObj;
            merged[existingIdx] = {
                ...older,
                ...newer,
                totalBalance: parseFloat(newer.totalBalance !== undefined ? newer.totalBalance : (older.totalBalance || 0)),
                withdrawLimit: parseFloat(newer.withdrawLimit !== undefined ? newer.withdrawLimit : (older.withdrawLimit || 0))
            };
        }
    }

    usersDatabase = merged;
    localStorage.setItem('wb_users', JSON.stringify(usersDatabase));
    return usersDatabase;
}

async function syncFromFirebase() {
    try {
        await fetchUsersDirectFromFirebase();

        if (activeUser) {
            const refreshedUser = usersDatabase.find(u => isSameUserIdentity(u, activeUser));
            if (refreshedUser) {
                const prevBal = parseFloat(activeUser.totalBalance || 0);
                const nextBal = parseFloat(refreshedUser.totalBalance !== undefined ? refreshedUser.totalBalance : prevBal);
                const balChanged = Math.abs(nextBal - prevBal) > 0.0001;

                activeUser = {
                    ...activeUser,
                    ...refreshedUser,
                    totalBalance: nextBal,
                    withdrawLimit: parseFloat(refreshedUser.withdrawLimit !== undefined ? refreshedUser.withdrawLimit : (activeUser.withdrawLimit || 0))
                };
                ensureUserAccountNumber(activeUser, false);
                localStorage.setItem('wb_active_session', JSON.stringify(activeUser));
                updateUIHeaderDetails();
                populateUserDynamicBanksWithLogos();
                if (balChanged) {
                    balanceVisibleNow = true;
                    if (balanceHideTimer) clearTimeout(balanceHideTimer);
                    balanceHideTimer = setTimeout(() => {
                        balanceVisibleNow = false;
                        renderBalances();
                    }, 5000);
                }
                renderBalances();
            }
        }

        const ts = Date.now();
        const [bRes, tRes] = await Promise.all([
            fetch(`${FIREBASE_DB_URL}/bannedEmails.json?t=${ts}`, { cache: "no-store" }),
            fetch(`${FIREBASE_DB_URL}/transactions.json?t=${ts}`, { cache: "no-store" })
        ]);

        const bData = await bRes.json();
        if (bData) {
            bannedEmails = Object.values(bData);
            localStorage.setItem('wb_banned', JSON.stringify(bannedEmails));
            if (activeUser && bannedEmails.some(bp => normalizePhoneDigits(bp) === normalizePhoneDigits(activeUser.phone) || bp === activeUser.phone)) {
                logout();
                return;
            }
        }

        const tData = await tRes.json();
        if (tData && typeof tData === 'object') {
            const txList = Object.values(tData)
                .filter(t => t && typeof t === 'object')
                .map(t => ({
                    ...t,
                    id: t.id || Date.now(),
                    method: sanitizeBrandStrings(t.method || ''),
                    phone: sanitizeBrandStrings(t.phone || ''),
                    trxId: sanitizeBrandStrings(t.trxId || ''),
                    userAccountNumber: sanitizeBrandStrings(t.userAccountNumber || '')
                }))
                .sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));

            allTransactions = txList;
            localStorage.setItem('wb_transactions', JSON.stringify(allTransactions));
            if (activeUser) {
                renderNotificationsList();
                if (!document.getElementById('inboxModal')?.classList.contains('hidden')) {
                    renderUserInboxHistory();
                }
            }
        }

        Promise.all([
            syncDepositNumbersFromFirebase(),
            syncOffersFromFirebase(),
            syncBannersFromFirebase(),
            syncSupportTicketsFromFirebase()
        ]).catch(() => {});
    } catch (err) {
        if (activeUser) {
            renderBalances();
            renderNotificationsList();
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    showInstallBannerOnLoad();
    updateOfferBadge();
    renderDashboardBannerSlider();
    usersDatabase.forEach(u => ensureUserAccountNumber(u, false));

    if (activeUser) {
        ensureUserAccountNumber(activeUser, true);
        localStorage.setItem('wb_active_session', JSON.stringify(activeUser));
        applyAccountAppIdentity(activeUser);
        document.getElementById('authSection')?.classList.add('hidden');
        document.getElementById('dashboardSection')?.classList.remove('hidden');
        
        updateUIHeaderDetails();
        updateAvatarDisplay();
        renderBalances();
        populateUserDynamicBanksWithLogos();
        renderNotificationsList();
    } else {
        applyAccountAppIdentity(null);
        document.getElementById('dashboardSection')?.classList.add('hidden');
        document.getElementById('authSection')?.classList.remove('hidden');
        let savedPhone = localStorage.getItem('wb_saved_phone');
        if (savedPhone) {
            let logPhoneInput = document.getElementById('logPhone');
            if (logPhoneInput) logPhoneInput.value = savedPhone;
        }
    }
    setLanguage(currentLang);
    connectInstantRealtimeListener();

    requestAnimationFrame(() => {
        setTimeout(() => {
            hideSplashScreen();
        }, 100);
    });

    syncFromFirebase();
    setInterval(() => {
        if (activeUser) {
            syncFromFirebase();
        }
    }, 1500);
});

window.addEventListener('focus', () => {
    if (activeUser) {
        syncFromFirebase();
    }
});

document.addEventListener('visibilitychange', () => {
    if (!document.hidden && activeUser) {
        connectInstantRealtimeListener();
        syncFromFirebase();
    }
});

function openAddMoneyModal() { 
    const modal = document.getElementById('addMoneyModal');
    if (modal) {
        modal.classList.toggle('hidden');
        if (!modal.classList.contains('hidden')) {
            syncFromFirebase();
            document.getElementById('adminNumberBox')?.classList.add('hidden');
            document.getElementById('addMoneyForm')?.reset();
            populateUserDynamicBanksWithLogos();
            updateFeeInfoBoxes();
        }
    }
}

function openFundTransferModal() { 
    const modal = document.getElementById('fundTransferModal');
    if (modal) {
        modal.classList.toggle('hidden');
        if (!modal.classList.contains('hidden')) {
            syncFromFirebase().then(() => {
                populateUserDynamicBanksWithLogos();
                updateFeeInfoBoxes();
                toggleTransferTargetInput();
            });
        }
    }
}

function openTopUpModal() { 
    showCustomAlert("Mobile Top Up", getMsg('topUpUnavailable'));
}
function openCardBankModal() { document.getElementById('cardBankModal')?.classList.toggle('hidden'); }
function toggleForgotModal() { document.getElementById('forgotModal')?.classList.toggle('hidden'); }

function updateAvatarDisplay() {
    const avatarEl = document.getElementById('userAvatarDisp');
    if (!avatarEl) return;
    if (activeUser && activeUser.photo) {
        avatarEl.style.backgroundImage = `url(${activeUser.photo})`;
        avatarEl.innerText = '';
    } else {
        avatarEl.style.backgroundImage = 'none';
        avatarEl.innerText = '👤';
    }
}

async function saveUserToFirebase(user) {
    try {
        const payload = { ...user, updatedAt: Date.now() };
        const phoneKey = sanitizeEmailKey(payload.phone);
        const accKey = sanitizeEmailKey(payload.accountNumber);
        const keys = Array.from(new Set([phoneKey, accKey].filter(Boolean)));
        await Promise.all(keys.map(k =>
            fetch(`${FIREBASE_DB_URL}/users/${k}.json`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })
        ));
    } catch (err) {}
}

async function saveTxToFirebase(txObj) {
    try {
        await fetch(`${FIREBASE_DB_URL}/transactions/tx_${txObj.id}.json`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(txObj)
        });
    } catch (err) {}
}

function togglePasswordVisibility(inputId, btn) {
    const input = document.getElementById(inputId);
    if (!input) return;
    if (input.type === 'password') {
        input.type = 'text';
        btn.innerText = '🙈';
    } else {
        input.type = 'password';
        btn.innerText = '👁️';
    }
}

async function handleForgotPassword(e) {
    e.preventDefault();
    try { await fetchUsersDirectFromFirebase(); } catch (err) {}
    const email = document.getElementById('forgotEmailInput').value.trim().toLowerCase();
    const phoneDigits = document.getElementById('forgotPhoneInput').value.replace(/\D/g, "");
    const user = usersDatabase.find(u =>
        String(u.email || '').trim().toLowerCase() === email &&
        (phoneDigits ? String(u.phone || '').replace(/\D/g, "").includes(phoneDigits) : true)
    );
    if (user) {
        showCustomAlert(getMsg('alertTitle'), `Password: ${user.password}`);
        toggleForgotModal();
    } else {
        showCustomAlert(getMsg('alertTitle'), 'Not found!');
    }
}

function handleCountryChange(selectEl) {
    const chosenLang = selectEl.options[selectEl.selectedIndex].getAttribute('data-lang');
    if (['bn', 'en', 'es'].includes(chosenLang)) {
        setLanguage(chosenLang);
    }
}

function toggleLangLoop() {
    const langOrder = ['bn', 'en', 'es'];
    let nextIdx = (langOrder.indexOf(currentLang) + 1) % langOrder.length;
    setLanguage(langOrder[nextIdx]);
}

function applyLanguageToTypingFields(lang) {
    const htmlLang = lang === 'bn' ? 'bn' : (lang === 'es' ? 'es' : 'en');
    document.documentElement.setAttribute('lang', htmlLang);
    document.querySelectorAll('input[type="text"], input[type="search"], textarea').forEach(el => {
        el.setAttribute('lang', htmlLang);
    });
}

function setLanguage(lang) {
    currentLang = ['bn', 'en', 'es'].includes(lang) ? lang : 'bn';
    localStorage.setItem('wb_lang', currentLang);
    applyLanguageToTypingFields(currentLang);

    const dashBtn = document.getElementById('dashLangBtn');
    if (dashBtn) dashBtn.innerText = currentLang.toUpperCase();

    document.querySelectorAll('.lang-btn').forEach(btn => btn.classList.remove('active'));
    if (currentLang === 'bn') document.getElementById('btnLangBN')?.classList.add('active');
    if (currentLang === 'en') document.getElementById('btnLangEN')?.classList.add('active');
    if (currentLang === 'es') document.getElementById('btnLangES')?.classList.add('active');

    document.querySelectorAll('[data-' + currentLang + ']').forEach(el => {
        el.innerText = el.getAttribute('data-' + currentLang);
    });

    document.querySelectorAll('[data-ph-' + currentLang + ']').forEach(el => {
        el.placeholder = el.getAttribute('data-ph-' + currentLang);
    });

    renderBalances();
    updateFeeInfoBoxes();
    if (!document.getElementById('notificationsModal')?.classList.contains('hidden')) {
        renderNotificationsList();
    }
    if (!document.getElementById('offersModal')?.classList.contains('hidden')) {
        renderUserOffersList();
    }
    if (!document.getElementById('inboxModal')?.classList.contains('hidden')) {
        renderUserInboxHistory();
    }
}

function switchTab(type) {
    const loginForm = document.getElementById('loginForm');
    const signUpForm = document.getElementById('signUpForm');
    const errEl = document.getElementById('errorText');
    if (errEl) errEl.style.display = 'none';

    if (type === 'login') {
        loginForm?.classList.remove('hidden');
        signUpForm?.classList.add('hidden');
        document.getElementById('loginTab')?.classList.add('active');
        document.getElementById('signUpTab')?.classList.remove('active');
    } else {
        signUpForm?.classList.remove('hidden');
        loginForm?.classList.add('hidden');
        document.getElementById('signUpTab')?.classList.add('active');
        document.getElementById('loginTab')?.classList.remove('active');
    }
}

async function handleSignUp(e) {
    e.preventDefault();

    const name = (document.getElementById('regName')?.value || '').trim();
    const email = (document.getElementById('regEmail')?.value || '').trim();
    const countryCodeSelect = document.getElementById('regCountryCode');
    const rawPhone = (document.getElementById('regPhone')?.value || '').trim();
    const password = (document.getElementById('regPass')?.value || '').trim();

    if (!name || !rawPhone || !password) {
        showCustomAlert(getMsg('alertTitle'), 'Please fill in all required fields!');
        return;
    }

    const selectedOpt = countryCodeSelect.options[countryCodeSelect.selectedIndex];
    const fullPhone = normalizeFullInternationalPhone(countryCodeSelect.value, rawPhone);
    const currency = selectedOpt ? (selectedOpt.getAttribute('data-currency') || '৳') : '৳';

    try {
        await fetchUsersDirectFromFirebase();
    } catch (err) {}

    const exists = usersDatabase.some(u =>
        isSameUserIdentity(u, { phone: fullPhone, email: email })
    );

    if (exists) {
        showCustomAlert(getMsg('alertTitle'), 'Account already exists with this phone or email!');
        return;
    }

    const accountNumber = generateUniqueAccountNumber(usersDatabase);

    const newUser = {
        name: name, 
        email: email, 
        phone: fullPhone,
        accountNumber: accountNumber,
        currency: currency, 
        password: password,
        photo: null, 
        totalBalance: 0.00, 
        withdrawLimit: 0.00,
        redeemedCodes: [],
        balances: { ...defaultBalances },
        updatedAt: Date.now()
    };

    usersDatabase.push(newUser);
    localStorage.setItem('wb_users', JSON.stringify(usersDatabase));
    localStorage.setItem('wb_saved_phone', fullPhone);

    await saveUserToFirebase(newUser);

    sendTelegramNotification(`🆕 <b>নতুন ইউজার সাইন আপ (${APP_BRAND_SHORT})!</b>\n💠 A/C: <code>${accountNumber}</code>\n👤 নাম: ${name}\n📱 ফোন: ${fullPhone}\n📧 ইমেইল: ${email}`);

    document.getElementById('signUpForm')?.reset();
    switchTab('login');

    const logPhoneEl = document.getElementById('logPhone');
    const logPassEl = document.getElementById('logPass');
    if (logPhoneEl) logPhoneEl.value = fullPhone;
    if (logPassEl) logPassEl.value = password;

    showCustomAlert(getMsg('alertTitle'), `Account created!\nA/C No: ${accountNumber}\nPhone: ${fullPhone}`);
}

async function handleLogin(e) {
    e.preventDefault();

    const inputRaw = (document.getElementById('logPhone')?.value || '').trim();
    const password = (document.getElementById('logPass')?.value || '').trim();
    const errEl = document.getElementById('errorText');
    if (errEl) errEl.style.display = 'none';

    let user = usersDatabase.find(u => u && String(u.password || '').trim() === password && doesLoginMatchUser(u, inputRaw));

    if (!user) {
        try {
            await fetchUsersDirectFromFirebase();
        } catch (err) {}
        user = usersDatabase.find(u => u && String(u.password || '').trim() === password && doesLoginMatchUser(u, inputRaw));
    } else {
        fetchUsersDirectFromFirebase().catch(() => {});
    }

    if (user) {
        if (bannedEmails.some(bp => {
            const bDigits = String(bp || "").replace(/\D/g, "");
            const uDigits = String(user.phone || "").replace(/\D/g, "");
            return (bDigits && uDigits && bDigits === uDigits) || bp === user.phone;
        })) {
            showCustomAlert(getMsg('alertTitle'), 'This account is suspended.');
            return;
        }

        activeUser = ensureUserAccountNumber({ ...user }, false);
        if (!activeUser.balances) activeUser.balances = { ...defaultBalances };
        if (activeUser.totalBalance === undefined) activeUser.totalBalance = 0.00;
        if (activeUser.withdrawLimit === undefined) activeUser.withdrawLimit = 0.00;
        if (!Array.isArray(activeUser.redeemedCodes)) activeUser.redeemedCodes = [];

        const idx = usersDatabase.findIndex(u => isSameUserIdentity(u, activeUser));
        if (idx !== -1) {
            usersDatabase[idx] = activeUser;
            localStorage.setItem('wb_users', JSON.stringify(usersDatabase));
        }

        localStorage.setItem('wb_active_session', JSON.stringify(activeUser));
        localStorage.setItem('wb_saved_phone', activeUser.phone);
        applyAccountAppIdentity(activeUser);

        document.getElementById('authSection')?.classList.add('hidden');
        document.getElementById('dashboardSection')?.classList.remove('hidden');
        
        updateUIHeaderDetails();
        updateAvatarDisplay();
        balanceVisibleNow = false;
        renderBalances();
        renderDashboardBannerSlider();
        populateUserDynamicBanksWithLogos();
        connectInstantRealtimeListener();
        renderNotificationsList();
        updateOfferBadge();
        updateFeeInfoBoxes();
        syncFromFirebase();
    } else {
        if (errEl) errEl.style.display = 'block';
    }
}

function renderBalances() {
    const pillText = document.getElementById('balancePillText');
    const symbolEl = document.getElementById('dashCurrencySymbol');
    const userCurr = getUserCurrency(activeUser);
    if (symbolEl && activeUser) symbolEl.innerText = userCurr;
    if (!pillText) return;

    if (balanceVisibleNow && activeUser) {
        const rawBal = activeUser.totalBalance !== undefined ? parseFloat(activeUser.totalBalance) : 0.00;
        pillText.innerText = `${userCurr} ${formatAmountLocale(rawBal)}`;
    } else {
        pillText.setAttribute('data-bn', 'Balance');
        pillText.setAttribute('data-en', 'Balance');
        pillText.setAttribute('data-es', 'Saldo');
        pillText.innerText = pillText.getAttribute('data-' + currentLang) || "Balance";
    }
}

async function toggleBalanceVisibility() {
    if (!activeUser) return;
    if (balanceHideTimer) clearTimeout(balanceHideTimer);

    balanceVisibleNow = true;
    renderBalances();

    await syncFromFirebase();
    balanceVisibleNow = true;
    renderBalances();

    balanceHideTimer = setTimeout(() => {
        balanceVisibleNow = false;
        renderBalances();
    }, 5000);
}

function logout() {
    activeUser = null;
    balanceVisibleNow = false;
    localStorage.removeItem('wb_active_session');
    applyAccountAppIdentity(null);
    document.getElementById('dashboardSection')?.classList.add('hidden');
    document.getElementById('authSection')?.classList.remove('hidden');
    document.getElementById('loginForm')?.reset();
}

function previewProfilePhoto(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(event) {
            tempProfilePhotoBase64 = event.target.result;
            const prev = document.getElementById('profileImagePreview');
            if (prev) {
                prev.style.backgroundImage = `url(${tempProfilePhotoBase64})`;
                prev.innerText = '';
            }
        };
        reader.readAsDataURL(file);
    }
}

function toggleProfileModal() {
    const modal = document.getElementById('profileModal');
    if (!modal) return;
    modal.classList.toggle('hidden');
    if (!modal.classList.contains('hidden') && activeUser) {
        ensureUserAccountNumber(activeUser, true);
        document.getElementById('profAccNoInput').value = activeUser.accountNumber || '';
        document.getElementById('profNameInput').value = activeUser.name || '';
        document.getElementById('profPhoneInput').value = activeUser.phone || '';
        document.getElementById('profPassInput').value = activeUser.password || '';
    }
}

function openInboxModal() {
    const modal = document.getElementById('inboxModal');
    if (!modal) return;
    modal.classList.toggle('hidden');
    if (!modal.classList.contains('hidden')) {
        renderUserInboxHistory();
        syncFromFirebase().then(() => renderUserInboxHistory());
    }
}

function renderUserInboxHistory() {
    const tbody = document.getElementById('userInboxModalBody');
    const filterSelect = document.getElementById('statementFilterSelect');
    const searchInput = document.getElementById('statementSearchInput');
    if (!tbody || !activeUser) return;
    
    const filterType = filterSelect ? filterSelect.value : 'ALL';
    const searchQ = searchInput ? searchInput.value.trim().toLowerCase() : '';

    let myTxs = allTransactions.filter(t => isTxBelongingToUser(t, activeUser));
    if (filterType !== 'ALL') {
        myTxs = myTxs.filter(t =>
            (t.type || '').includes(filterType) ||
            (filterType === 'AdminCredit' && (t.type || '').includes('Admin')) ||
            (filterType === 'Withdraw' && (t.type || '').includes('WBTransfer'))
        );
    }
    if (searchQ) {
        myTxs = myTxs.filter(t =>
            (t.trxId || '').toLowerCase().includes(searchQ) ||
            (t.method || '').toLowerCase().includes(searchQ) ||
            (t.type || '').toLowerCase().includes(searchQ) ||
            (t.phone || '').toLowerCase().includes(searchQ)
        );
    }

    if (myTxs.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:#64748b; font-weight:bold;">${getMsg('noRecords')}</td></tr>`;
        return;
    }

    const curr = getUserCurrency(activeUser);
    tbody.innerHTML = myTxs.slice(0, 100).map(t => {
        let statusBadge = `<span class="status-pending">Pending ⏳</span>`;
        if (['AdminCredit', 'OfferBonus', 'WBTransferIn'].includes(t.type)) {
            statusBadge = `<span class="status-approved">Credited ✅</span>`;
        } else if (t.type === 'WBTransferOut') {
            statusBadge = `<span class="status-approved">Sent ✅</span>`;
        } else if (t.type === 'AdminDebit') {
            statusBadge = `<span class="status-rejected">Debited 💠</span>`;
        } else if (t.status === 'Approved') {
            statusBadge = `<span class="status-approved">Approved ✅</span>`;
        } else if (t.status === 'Rejected') {
            statusBadge = `<span class="status-rejected">Rejected ❌</span>`;
        }
        
        const txCurr = t.currency || curr;
        const feeVal = parseFloat(t.fee || 0);
        let typeTitle = t.type;
        if (t.type === 'AdminCredit') typeTitle = 'Aurex Global Add Balance';
        if (t.type === 'AdminDebit') typeTitle = 'Aurex Global Deduct Balance';
        if (t.type === 'OfferBonus') typeTitle = 'Promo Offer Bonus';
        if (t.type === 'WBTransferOut') typeTitle = 'Sent via AGL A/C';
        if (t.type === 'WBTransferIn') typeTitle = 'Received via AGL A/C';

        const isDebit = ['AdminDebit', 'Withdraw', 'WBTransferOut'].includes(t.type);
        return `
            <tr>
                <td>${t.dateStr || ''}</td>
                <td><b>${typeTitle}</b><br><small style="color:#64748b;">${sanitizeBrandStrings(t.phone || '')}</small></td>
                <td>${sanitizeBrandStrings(t.method || '')}<br><small style="color:#0284c7;">Bal: ${txCurr} ${formatAmountLocale(t.remBal || 0)}</small></td>
                <td style="color:${isDebit ? '#ef4444' : '#059669'}; font-weight:bold;">
                    ${isDebit ? '-' : '+'}${txCurr} ${formatAmountLocale(t.amount)}<br>
                    <small style="color:#64748b;">Fee: ${txCurr} ${formatAmountLocale(feeVal)}</small>
                </td>
                <td><code>${sanitizeBrandStrings(t.trxId || '')}</code></td>
                <td>
                    ${statusBadge}<br>
                    <button type="button" onclick="downloadTransactionReceipt('${t.id}')" style="margin-top:4px; background:#0284c7; color:white; border:none; padding:2px 6px; border-radius:4px; font-size:10px; cursor:pointer;">📥 Receipt</button>
                </td>
            </tr>`;
    }).join('');
}

async function updateUserProfile(e) {
    e.preventDefault();
    if (!activeUser) return;
    ensureUserAccountNumber(activeUser, true);
    activeUser.name = document.getElementById('profNameInput').value;
    activeUser.password = document.getElementById('profPassInput').value;
    if (tempProfilePhotoBase64) activeUser.photo = tempProfilePhotoBase64;

    const userIndex = usersDatabase.findIndex(u => isSameUserIdentity(u, activeUser));
    if (userIndex !== -1) {
        usersDatabase[userIndex] = activeUser;
        localStorage.setItem('wb_users', JSON.stringify(usersDatabase));
        localStorage.setItem('wb_active_session', JSON.stringify(activeUser));
        await saveUserToFirebase(activeUser);
    }
    updateUIHeaderDetails();
    updateAvatarDisplay();
    showCustomAlert(getMsg('alertTitle'), getMsg('profileUpdated'));
    toggleProfileModal();
}

async function handleTopUpSubmit(e) {
    e.preventDefault();
    showCustomAlert("Mobile Top Up", getMsg('topUpUnavailable'));
}

async function handleCardBankSubmit(e) {
    e.preventDefault();
    showCustomAlert(getMsg('alertTitle'), getMsg('reqSubmitted'));
}

async function executeDirectAGLAccountTransfer(receiverAccRaw, amount, appliedFee, senderCurr) {
    if (!validateOperationAgainstLimit(amount, 'Transfer')) return;

    const targetAcc = receiverAccRaw.trim().toUpperCase().replace(/^WB-/, ACCOUNT_PREFIX);
    usersDatabase.forEach(u => ensureUserAccountNumber(u, false));

    const senderIdx = usersDatabase.findIndex(u => isSameUserIdentity(u, activeUser));
    const receiverIdx = usersDatabase.findIndex(u => (u.accountNumber || "").toUpperCase() === targetAcc);

    if (receiverIdx === -1) {
        showCustomAlert(getMsg('alertTitle'), getMsg('receiverNotFound'));
        return;
    }

    const receiverUser = ensureUserAccountNumber(usersDatabase[receiverIdx], false);
    if (isSameUserIdentity(receiverUser, activeUser)) {
        showCustomAlert(getMsg('alertTitle'), getMsg('selfTransferErr'));
        return;
    }

    const senderBal = parseFloat(activeUser.totalBalance || 0);
    const totalDebit = amount + appliedFee;

    if (senderBal < totalDebit) {
        showCustomAlert(getMsg('alertTitle'), `${getMsg('noBalance')} (Amount + Fee: ${senderCurr} ${formatAmountLocale(totalDebit)})`);
        return;
    }

    const newSenderBal = Math.max(0, senderBal - totalDebit);
    const receiverCurr = getUserCurrency(receiverUser);
    const newReceiverBal = parseFloat(receiverUser.totalBalance || 0) + amount;

    activeUser.totalBalance = newSenderBal;
    if (senderIdx !== -1) usersDatabase[senderIdx] = activeUser;

    receiverUser.totalBalance = newReceiverBal;
    usersDatabase[receiverIdx] = receiverUser;

    localStorage.setItem('wb_users', JSON.stringify(usersDatabase));
    localStorage.setItem('wb_active_session', JSON.stringify(activeUser));

    await saveUserToFirebase(activeUser);
    await saveUserToFirebase(receiverUser);

    const now = new Date();
    const dateStr = now.toLocaleDateString('bn-BD');
    const timeStr = now.toLocaleTimeString('bn-BD');
    const sharedTrxId = 'AGL_A2A_' + Math.floor(100000 + Math.random() * 900000);

    const senderTx = {
        id: Date.now(),
        userEmail: activeUser.phone,
        userName: activeUser.name,
        userAccountNumber: activeUser.accountNumber || '',
        type: 'WBTransferOut',
        method: AGL_DIRECT_TRANSFER_METHOD,
        phone: `${receiverUser.name} (${receiverUser.accountNumber})`,
        amount: amount,
        fee: appliedFee,
        currency: senderCurr,
        remBal: newSenderBal,
        trxId: sharedTrxId,
        status: 'Approved',
        dateStr: dateStr,
        timeStr: timeStr
    };

    const receiverTx = {
        id: Date.now() + 1,
        userEmail: receiverUser.phone,
        userName: receiverUser.name,
        userAccountNumber: receiverUser.accountNumber || '',
        type: 'WBTransferIn',
        method: AGL_DIRECT_TRANSFER_METHOD,
        phone: `${activeUser.name} (${activeUser.accountNumber})`,
        amount: amount,
        fee: 0.00,
        currency: receiverCurr,
        remBal: newReceiverBal,
        trxId: sharedTrxId,
        status: 'Approved',
        dateStr: dateStr,
        timeStr: timeStr
    };

    allTransactions.unshift(senderTx, receiverTx);
    localStorage.setItem('wb_transactions', JSON.stringify(allTransactions));
    await saveTxToFirebase(senderTx);
    await saveTxToFirebase(receiverTx);

    sendTelegramNotification(`💸 <b>সরাসরি AGL অ্যাকাউন্ট ট্রান্সফার!</b>\n🔑 TrxID: <code>${sharedTrxId}</code>\n📤 প্রেরক: ${activeUser.name} (<code>${activeUser.accountNumber}</code>)\n📥 প্রাপক: ${receiverUser.name} (<code>${receiverUser.accountNumber}</code>)\n💰 পরিমাণ: ${senderCurr}${formatAmountLocale(amount)}\n💸 ফি: ${senderCurr}${formatAmountLocale(appliedFee)}`);

    balanceVisibleNow = true;
    renderBalances();
    renderNotificationsList();
    openFundTransferModal();
    showCustomAlert(getMsg('alertTitle'), `${getMsg('wbTransferSuccess')}\nTrxID: ${sharedTrxId}`);
}

async function submitTransactionRequest(e, type) {
    e.preventDefault();
    await syncFromFirebase();

    const form = e.target;
    const method = form.querySelector('.methodSelect').value;
    const phone = form.querySelector('.phoneInput').value.trim();
    const amount = parseFloat(form.querySelector('.amountInput').value);
    let trxId = form.querySelector('.trxInput').value.trim();
    const secPass = form.querySelector('.secPassInput').value;

    if (secPass !== activeUser.password) {
        showCustomAlert(getMsg('alertTitle'), getMsg('wrongPass'));
        return;
    }

    ensureUserAccountNumber(activeUser, false);
    const currentBal = activeUser.totalBalance !== undefined ? parseFloat(activeUser.totalBalance) : 0.00;
    const userCurr = getUserCurrency(activeUser);
    const appliedFee = TRANSACTION_FEES[type] || 0.00;

    const isDirectTransfer = type === 'Withdraw' && (method === AGL_DIRECT_TRANSFER_METHOD || /^(AGL-|WB-)/i.test(phone));
    const opLabel = type === 'Deposit' ? 'Deposit' : (isDirectTransfer ? 'Transfer' : 'Withdraw');

    if (!validateOperationAgainstLimit(amount, opLabel)) {
        return;
    }

    if (isDirectTransfer) {
        await executeDirectAGLAccountTransfer(phone, amount, appliedFee, userCurr);
        form.reset();
        return;
    }

    if (!trxId) trxId = 'AGL_TRX_' + Math.floor(100000 + Math.random() * 900000);

    if (type === 'Withdraw') {
        const totalDebitNeeded = amount + appliedFee;
        if (currentBal <= 0 || totalDebitNeeded > currentBal) {
            showCustomAlert(getMsg('alertTitle'), `${getMsg('noBalance')} (Amount + Fee: ${userCurr} ${formatAmountLocale(totalDebitNeeded)})`);
            return;
        }
    }

    const now = new Date();
    const txObj = {
        id: Date.now(),
        userEmail: activeUser.phone,
        userName: activeUser.name,
        userAccountNumber: activeUser.accountNumber || '',
        type: type,
        method: method,
        phone: phone,
        amount: amount,
        fee: appliedFee,
        currency: userCurr,
        trxId: trxId,
        status: 'Pending',
        remBal: currentBal,
        dateStr: now.toLocaleDateString('bn-BD'),
        timeStr: now.toLocaleTimeString('bn-BD')
    };

    allTransactions.unshift(txObj);
    localStorage.setItem('wb_transactions', JSON.stringify(allTransactions));
    await saveTxToFirebase(txObj);

    sendTelegramNotification(`⏳ <b>${type} রিকোয়েস্ট (${APP_BRAND_SHORT})!</b>\n💠 A/C: <code>${activeUser.accountNumber || 'N/A'}</code>\n👤 ইউজার: ${activeUser.name}\n📱 নম্বর: ${activeUser.phone}\n🏦 মেথড: ${method}\n💰 পরিমাণ: ${userCurr}${formatAmountLocale(amount)}\n💸 ফি: ${userCurr}${formatAmountLocale(appliedFee)}\n🔑 TrxID: ${trxId}`);
    
    showCustomAlert(getMsg('alertTitle'), getMsg('reqSubmitted'));
    form.reset();
    if (type === 'Deposit') openAddMoneyModal();
    if (type === 'Withdraw') openFundTransferModal();
    renderNotificationsList();
    if (!document.getElementById('inboxModal')?.classList.contains('hidden')) {
        renderUserInboxHistory();
    }
}
