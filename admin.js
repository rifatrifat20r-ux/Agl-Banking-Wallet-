const ADMIN_FIREBASE_URL = "https://wallet-banking-default-rtdb.firebaseio.com/";
const ADMIN_BOT_TOKEN = "8898294688:AAH6ngVGDHwNJ1Fpri9OiNgd2nqCDvs9BFE";
const ADMIN_CHAT_ID = "7560607133";

const ADMIN_BRAND_FULL = "AUREX GLOBAL LEDGER";
const ADMIN_BRAND_SHORT = "AGL";
const ADMIN_ACC_PREFIX = "AGL-";

const ADMIN_ACCESS_USER = "admin";
const ADMIN_ACCESS_PASS = "agl@2026";

let adminUsers = [];
let adminTransactions = [];
let adminBanned = [];
let adminDepositMap = {};
let adminOffersList = [];
let adminBannersList = [];
let adminSupportList = [];
let uploadedBannerDataUrl = "";
let txFilterTimer = null;
let userFilterTimer = null;

function cleanBrandText(str) {
    if (typeof str !== 'string') return str;
    return str
        .replace(/World\s*Bank/gi, 'Aurex Global Ledger')
        .replace(/ওয়ার্ল্ড\s*ব্যাংক/g, 'Aurex Global Ledger')
        .replace(/\bWB-([0-9]+)/gi, 'AGL-$1')
        .replace(/\bWB_A2A_/g, 'AGL_A2A_')
        .replace(/\bWB_PROMO_/g, 'AGL_PROMO_')
        .replace(/\bWB_TRX_/g, 'AGL_TRX_');
}

function normDigits(p) {
    if (!p) return "";
    let d = String(p).replace(/\D/g, "");
    if (d.startsWith("880") && d.length > 10) d = d.slice(3);
    if (d.startsWith("0") && d.length >= 10) d = d.slice(1);
    return d;
}

function sameAdminUser(a, b) {
    if (!a || !b) return false;
    if (a.accountNumber && b.accountNumber && String(a.accountNumber).trim().toUpperCase() === String(b.accountNumber).trim().toUpperCase()) return true;
    const pa = String(a.phone || "").replace(/\s+/g, "");
    const pb = String(b.phone || "").replace(/\s+/g, "");
    if (pa && pb && pa === pb) return true;
    const da = String(a.phone || "").replace(/\D/g, "");
    const db = String(b.phone || "").replace(/\D/g, "");
    if (da && db && da === db) return true;
    return false;
}

function generateAGLAccount(existing = adminUsers) {
    const used = new Set(existing.map(u => u.accountNumber).filter(Boolean));
    let code = "";
    do {
        let digits = "";
        for (let i = 0; i < 10; i++) digits += Math.floor(Math.random() * 10);
        code = `${ADMIN_ACC_PREFIX}${digits}`;
    } while (used.has(code));
    return code;
}

function normalizeUserAccount(user) {
    if (!user || typeof user !== 'object') return user;
    if (!user.accountNumber) {
        user.accountNumber = generateAGLAccount(adminUsers);
    } else if (/^WB-/i.test(user.accountNumber)) {
        user.accountNumber = user.accountNumber.replace(/^WB-/i, ADMIN_ACC_PREFIX);
    }
    user.totalBalance = parseFloat(user.totalBalance || 0);
    user.withdrawLimit = parseFloat(user.withdrawLimit || 0);
    return user;
}

function sanitizeKey(k) {
    return k ? String(k).replace(/[^a-zA-Z0-9]/g, "_") : "";
}

function fmtAmt(val) {
    return parseFloat(val || 0).toFixed(2);
}

function showAdminToast(msg) {
    const el = document.getElementById('adminToast');
    if (!el) return;
    el.innerText = cleanBrandText(msg);
    el.classList.remove('hidden');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.add('hidden'), 2400);
}

function sendAdminTelegram(text) {
    if (!ADMIN_BOT_TOKEN || !ADMIN_CHAT_ID) return;
    fetch(`https://api.telegram.org/bot${ADMIN_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: ADMIN_CHAT_ID, text, parse_mode: 'HTML' })
    }).catch(() => {});
}

async function persistAdminUserRecord(user, fbKeyHint = "") {
    const norm = normalizeUserAccount({ ...user });
    norm.updatedAt = Date.now();
    const phoneKey = sanitizeKey(norm.phone);
    const accKey = sanitizeKey(norm.accountNumber);
    const keysToWrite = Array.from(new Set([fbKeyHint, phoneKey, accKey].filter(Boolean)));

    await Promise.all(keysToWrite.map(k =>
        fetch(`${ADMIN_FIREBASE_URL}/users/${k}.json`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(norm)
        })
    ));

    const idx = adminUsers.findIndex(u => sameAdminUser(u, norm));
    if (idx !== -1) {
        adminUsers[idx] = { ...adminUsers[idx], ...norm };
    }
    return norm;
}

function handleAdminLogin(e) {
    e.preventDefault();
    const u = document.getElementById('adminUserInput').value.trim();
    const p = document.getElementById('adminPassInput').value;
    if (u === ADMIN_ACCESS_USER && p === ADMIN_ACCESS_PASS) {
        sessionStorage.setItem('agl_admin_auth', '1');
        document.getElementById('adminLoginOverlay').classList.add('hidden');
        document.getElementById('adminDashboard').classList.remove('hidden');
        fullAdminSync();
    } else {
        document.getElementById('adminLoginErr').style.display = 'block';
    }
}

function handleAdminLogout() {
    sessionStorage.removeItem('agl_admin_auth');
    document.getElementById('adminDashboard').classList.add('hidden');
    document.getElementById('adminLoginOverlay').classList.remove('hidden');
}

function switchAdminTab(tabId, btnEl) {
    document.querySelectorAll('.admin-panel').forEach(p => p.classList.add('hidden'));
    document.getElementById(tabId)?.classList.remove('hidden');
    document.querySelectorAll('.admin-tab').forEach(b => b.classList.remove('active'));
    if (btnEl) btnEl.classList.add('active');
}

function debouncedRenderTx() {
    if (txFilterTimer) clearTimeout(txFilterTimer);
    txFilterTimer = setTimeout(renderAdminTransactions, 100);
}

function debouncedRenderUsers() {
    if (userFilterTimer) clearTimeout(userFilterTimer);
    userFilterTimer = setTimeout(renderAdminUsers, 100);
}

async function fullAdminSync() {
    try {
        const ts = Date.now();
        const [uRes, tRes, bRes, dRes, oRes, bnRes, sRes] = await Promise.all([
            fetch(`${ADMIN_FIREBASE_URL}/users.json?t=${ts}`, { cache: "no-store" }).then(r => r.json()),
            fetch(`${ADMIN_FIREBASE_URL}/transactions.json?t=${ts}`, { cache: "no-store" }).then(r => r.json()),
            fetch(`${ADMIN_FIREBASE_URL}/bannedEmails.json?t=${ts}`, { cache: "no-store" }).then(r => r.json()),
            fetch(`${ADMIN_FIREBASE_URL}/depositNumbers.json?t=${ts}`, { cache: "no-store" }).then(r => r.json()),
            fetch(`${ADMIN_FIREBASE_URL}/offers.json?t=${ts}`, { cache: "no-store" }).then(r => r.json()),
            fetch(`${ADMIN_FIREBASE_URL}/dashboardBanners.json?t=${ts}`, { cache: "no-store" }).then(r => r.json()),
            fetch(`${ADMIN_FIREBASE_URL}/supportTickets.json?t=${ts}`, { cache: "no-store" }).then(r => r.json())
        ]);

        const parsedUsers = [];
        if (uRes && typeof uRes === 'object') {
            for (const [fbKey, rawU] of Object.entries(uRes)) {
                if (!rawU || typeof rawU !== 'object') continue;
                const uObj = normalizeUserAccount({ ...rawU, _fbKey: fbKey });
                const existingIdx = parsedUsers.findIndex(item => sameAdminUser(item, uObj));
                if (existingIdx === -1) {
                    parsedUsers.push(uObj);
                } else {
                    const prev = parsedUsers[existingIdx];
                    const newer = (Number(uObj.updatedAt) || 0) >= (Number(prev.updatedAt) || 0) ? uObj : prev;
                    const older = newer === uObj ? prev : uObj;
                    parsedUsers[existingIdx] = {
                        ...older,
                        ...newer,
                        totalBalance: parseFloat(newer.totalBalance !== undefined ? newer.totalBalance : (older.totalBalance || 0)),
                        withdrawLimit: parseFloat(newer.withdrawLimit !== undefined ? newer.withdrawLimit : (older.withdrawLimit || 0)),
                        _fbKey: newer._fbKey || older._fbKey
                    };
                }
            }
        }
        adminUsers = parsedUsers;

        adminTransactions = tRes
            ? Object.values(tRes)
                .filter(tx => tx && typeof tx === 'object')
                .sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0))
                .map(tx => ({
                    ...tx,
                    method: cleanBrandText(tx.method || ''),
                    phone: cleanBrandText(tx.phone || ''),
                    trxId: cleanBrandText(tx.trxId || ''),
                    userAccountNumber: cleanBrandText(tx.userAccountNumber || '')
                }))
            : [];
        adminBanned = bRes ? Object.values(bRes) : [];

        adminDepositMap = {};
        if (dRes) {
            for (const [k, v] of Object.entries(dRes)) {
                adminDepositMap[cleanBrandText(k)] = cleanBrandText(v);
            }
        }

        adminOffersList = oRes
            ? Object.values(oRes).reverse().map(o => ({
                ...o,
                title: cleanBrandText(o.title || ''),
                desc: cleanBrandText(o.desc || '')
            }))
            : [];

        adminBannersList = bnRes
            ? Object.values(bnRes).filter(b => b && b.image).slice(0, 5)
            : [];

        adminSupportList = sRes
            ? Object.values(sRes).reverse().map(s => ({
                ...s,
                message: cleanBrandText(s.message || ''),
                reply: cleanBrandText(s.reply || '')
            }))
            : [];

        updateAdminStats();
        renderAdminTransactions();
        renderAdminUsers();
        renderAdminBanners();
        renderDepositMethods();
        renderAdminOffers();
        renderAdminSupport();
    } catch (err) {
        showAdminToast("Sync error. Check connection.");
    }
}

function updateAdminStats() {
    document.getElementById('statTotalUsers').innerText = adminUsers.length;
    document.getElementById('statPendingTx').innerText = adminTransactions.filter(t => t.status === 'Pending').length;
    document.getElementById('statSupportCount').innerText = adminSupportList.length;
    document.getElementById('statBannerCount').innerText = adminBannersList.length;
}

function renderAdminTransactions() {
    const tbody = document.getElementById('adminTxTableBody');
    if (!tbody) return;

    const q = (document.getElementById('txSearchInput')?.value || '').trim().toLowerCase();
    const stFilter = document.getElementById('txStatusFilter')?.value || 'ALL';

    let rows = adminTransactions.filter(t => {
        if (stFilter !== 'ALL' && t.status !== stFilter) return false;
        if (!q) return true;
        return (
            (t.trxId || '').toLowerCase().includes(q) ||
            (t.userEmail || '').toLowerCase().includes(q) ||
            (t.userName || '').toLowerCase().includes(q) ||
            (t.userAccountNumber || '').toLowerCase().includes(q) ||
            (t.phone || '').toLowerCase().includes(q)
        );
    });

    if (rows.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:#94a3b8;">No transactions found.</td></tr>`;
        return;
    }

    tbody.innerHTML = rows.slice(0, 120).map(t => {
        const stClass = t.status === 'Approved' ? 'st-approved' : (t.status === 'Rejected' ? 'st-rejected' : 'st-pending');
        const curr = t.currency || '৳';
        const isPending = t.status === 'Pending' && (t.type === 'Deposit' || t.type === 'Withdraw');

        return `
            <tr>
                <td><strong>${t.userName || 'User'}</strong><br><small>${t.userEmail || ''}</small><br><small>${t.dateStr || ''} ${t.timeStr || ''}</small></td>
                <td><code>${t.userAccountNumber || 'N/A'}</code><br><strong>${t.type}</strong></td>
                <td>${t.method || ''}<br><small>${t.phone || ''}</small></td>
                <td><strong>${curr} ${fmtAmt(t.amount)}</strong><br><small>Fee: ${curr} ${fmtAmt(t.fee || 0)}</small></td>
                <td><code>${t.trxId || ''}</code></td>
                <td><span class="badge-status ${stClass}">${t.status || 'Pending'}</span></td>
                <td>
                    ${isPending ? `
                        <div class="action-row">
                            <button type="button" class="btn-sm btn-approve" onclick="decideTransaction(${t.id}, 'Approved')">Approve</button>
                            <button type="button" class="btn-sm btn-reject" onclick="decideTransaction(${t.id}, 'Rejected')">Reject</button>
                        </div>
                    ` : `<small style="color:#94a3b8;">Done</small>`}
                </td>
            </tr>
        `;
    }).join('');
}

async function decideTransaction(txId, decision) {
    const tx = adminTransactions.find(t => String(t.id) === String(txId));
    if (!tx || tx.status !== 'Pending') return;

    const uIdx = adminUsers.findIndex(u => sameAdminUser(u, { phone: tx.userEmail, accountNumber: tx.userAccountNumber }));
    const user = uIdx !== -1 ? normalizeUserAccount(adminUsers[uIdx]) : null;
    const amt = parseFloat(tx.amount || 0);
    const fee = parseFloat(tx.fee || 0);

    if (decision === 'Approved' && user) {
        const limitVal = parseFloat(user.withdrawLimit || 0);
        if (limitVal <= 0 || amt > limitVal) {
            showAdminToast(`Amount exceeds user's limit (${user.currency || '৳'} ${fmtAmt(limitVal)}).`);
            return;
        }
        let bal = parseFloat(user.totalBalance || 0);
        if (tx.type === 'Deposit') {
            bal = Math.max(0, bal + amt - fee);
        } else if (tx.type === 'Withdraw') {
            const need = amt + fee;
            if (bal < need) {
                showAdminToast("User balance is insufficient for approval.");
                return;
            }
            bal = Math.max(0, bal - need);
        }
        user.totalBalance = bal;
        tx.remBal = bal;
        tx.userEmail = user.phone;
        tx.userAccountNumber = user.accountNumber;
        adminUsers[uIdx] = user;

        await persistAdminUserRecord(user, user._fbKey);
    }

    tx.status = decision;
    await fetch(`${ADMIN_FIREBASE_URL}/transactions/tx_${tx.id}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tx)
    });

    sendAdminTelegram(`💠 <b>${ADMIN_BRAND_SHORT} ${decision}:</b> ${tx.type} (${tx.currency || '৳'}${fmtAmt(amt)}) — ${tx.userName} (<code>${tx.userAccountNumber || 'N/A'}</code>)`);
    showAdminToast(`Transaction ${decision}`);
    fullAdminSync();
}

function renderAdminUsers() {
    const tbody = document.getElementById('adminUsersTableBody');
    if (!tbody) return;

    const q = (document.getElementById('userSearchInput')?.value || '').trim().toLowerCase();
    const list = adminUsers.filter(u => {
        if (!q) return true;
        return (
            (u.name || '').toLowerCase().includes(q) ||
            (u.phone || '').toLowerCase().includes(q) ||
            (u.accountNumber || '').toLowerCase().includes(q)
        );
    });

    if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:#94a3b8;">No users found.</td></tr>`;
        return;
    }

    tbody.innerHTML = list.map((u, idx) => {
        const curr = u.currency || '৳';
        const isBanned = adminBanned.includes(u.phone);
        const safeId = sanitizeKey(u.phone || u.accountNumber || String(idx));
        return `
            <tr>
                <td><code>${u.accountNumber}</code></td>
                <td>
                    <strong>${u.name || 'User'}</strong><br>
                    <small>${u.phone || ''}</small><br>
                    <span class="pwd-pill">🔑 Pass: ${u.password || 'N/A'}</span>
                </td>
                <td><strong>${curr} ${fmtAmt(u.totalBalance)}</strong></td>
                <td>${curr} ${fmtAmt(u.withdrawLimit)}</td>
                <td>
                    <div class="action-row">
                        <input type="number" step="0.01" id="adjAmt_${safeId}" class="mini-input" placeholder="Amount">
                        <button type="button" class="btn-sm btn-credit" onclick="adjustUserBalance('${encodeURIComponent(u.phone || '')}', '${safeId}', 'credit')">+ Add</button>
                        <button type="button" class="btn-sm btn-debit" onclick="adjustUserBalance('${encodeURIComponent(u.phone || '')}', '${safeId}', 'debit')">- Deduct</button>
                        <input type="number" step="0.01" id="adjLim_${safeId}" class="mini-input" value="${parseFloat(u.withdrawLimit || 0)}" placeholder="Limit">
                        <button type="button" class="btn-sm btn-approve" onclick="updateUserLimit('${encodeURIComponent(u.phone || '')}', '${safeId}')">Set Limit</button>
                    </div>
                </td>
                <td>
                    <button type="button" class="btn-sm btn-ban" onclick="toggleBanUser('${u.phone}')">${isBanned ? 'Unban' : 'Ban'}</button>
                </td>
            </tr>
        `;
    }).join('');
}

async function adjustUserBalance(encodedPhone, safeId, mode) {
    const phone = decodeURIComponent(encodedPhone || '');
    const user = normalizeUserAccount(adminUsers.find(u => u.phone === phone || normDigits(u.phone) === normDigits(phone)));
    const val = parseFloat(document.getElementById(`adjAmt_${safeId}`)?.value);
    if (!user) {
        showAdminToast("User not found.");
        return;
    }
    if (isNaN(val) || val <= 0) {
        showAdminToast("Enter a valid positive amount.");
        return;
    }

    let bal = parseFloat(user.totalBalance || 0);
    bal = mode === 'credit' ? bal + val : Math.max(0, bal - val);
    user.totalBalance = bal;

    await persistAdminUserRecord(user, user._fbKey);

    const now = new Date();
    const txObj = {
        id: Date.now(),
        userEmail: user.phone,
        userName: user.name,
        userAccountNumber: user.accountNumber,
        type: mode === 'credit' ? 'AdminCredit' : 'AdminDebit',
        method: `${ADMIN_BRAND_FULL} Control`,
        phone: user.phone,
        amount: val,
        fee: 0.00,
        currency: user.currency || '৳',
        remBal: bal,
        trxId: `AGL_CTL_${Math.floor(100000 + Math.random() * 900000)}`,
        status: 'Approved',
        dateStr: now.toLocaleDateString('bn-BD'),
        timeStr: now.toLocaleTimeString('bn-BD')
    };

    await fetch(`${ADMIN_FIREBASE_URL}/transactions/tx_${txObj.id}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(txObj)
    });

    sendAdminTelegram(`💠 <b>${ADMIN_BRAND_SHORT} ${mode === 'credit' ? 'Balance Added' : 'Balance Deducted'}:</b> ${user.name} (<code>${user.accountNumber}</code>) — ${user.currency || '৳'}${fmtAmt(val)} | New Bal: ${user.currency || '৳'}${fmtAmt(bal)}`);
    showAdminToast(`Balance ${mode === 'credit' ? 'added' : 'deducted'}: ${user.currency || '৳'} ${fmtAmt(bal)}`);
    fullAdminSync();
}

async function updateUserLimit(encodedPhone, safeId) {
    const phone = decodeURIComponent(encodedPhone || '');
    const user = normalizeUserAccount(adminUsers.find(u => u.phone === phone || normDigits(u.phone) === normDigits(phone)));
    const lim = parseFloat(document.getElementById(`adjLim_${safeId}`)?.value);
    if (!user) {
        showAdminToast("User not found.");
        return;
    }
    if (isNaN(lim) || lim < 0) {
        showAdminToast("Enter a valid limit (0 or above).");
        return;
    }

    user.withdrawLimit = lim;
    await persistAdminUserRecord(user, user._fbKey);

    sendAdminTelegram(`🔒 <b>${ADMIN_BRAND_SHORT} Transaction Limit Updated:</b> ${user.name} (<code>${user.accountNumber}</code>) — Limit: ${user.currency || '৳'}${fmtAmt(lim)}`);
    showAdminToast(`Transaction limit set to ${user.currency || '৳'} ${fmtAmt(lim)}`);
    fullAdminSync();
}

async function toggleBanUser(phone) {
    const idx = adminBanned.indexOf(phone);
    if (idx === -1) adminBanned.push(phone);
    else adminBanned.splice(idx, 1);

    await fetch(`${ADMIN_FIREBASE_URL}/bannedEmails.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(adminBanned)
    });

    showAdminToast("Account status updated");
    fullAdminSync();
}

function previewBannerUrlInput(urlVal) {
    const box = document.getElementById('adminBannerPreviewBox');
    const img = document.getElementById('adminBannerPreviewImg');
    const txt = document.getElementById('adminBannerPreviewText');
    const cap = document.getElementById('bannerCaptionInput')?.value || 'Banner Preview';
    const src = (urlVal || '').trim() || uploadedBannerDataUrl;
    if (!box || !img || !txt) return;
    if (src) {
        img.src = src;
        txt.innerText = cap;
        box.classList.remove('hidden');
    } else {
        box.classList.add('hidden');
    }
}

function handleBannerFileSelect(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(ev) {
        uploadedBannerDataUrl = ev.target.result;
        previewBannerUrlInput(uploadedBannerDataUrl);
    };
    reader.readAsDataURL(file);
}

function renderAdminBanners() {
    const box = document.getElementById('adminBannersList');
    if (!box) return;
    if (adminBannersList.length === 0) {
        box.innerHTML = `<p style="color:#94a3b8; font-size:12px;">No custom banners added yet (default 4 banners active).</p>`;
        return;
    }
    box.innerHTML = adminBannersList.slice(0, 5).map(b => `
        <div class="item-card">
            <img class="banner-thumb" src="${b.image}" alt="${b.caption || 'Banner'}">
            <div style="flex:1;">
                <strong>${b.caption || 'Slide Banner'}</strong>
                <span>Auto-slide: Every 3s</span>
            </div>
            <button type="button" class="btn-sm btn-reject" onclick="deleteAdminBanner('${b.id}')">Delete</button>
        </div>
    `).join('');
}

async function saveDashboardBanner(e) {
    e.preventDefault();
    const caption = cleanBrandText(document.getElementById('bannerCaptionInput').value.trim()) || 'Aurex Global Banner';
    const urlInput = document.getElementById('bannerUrlInput').value.trim();
    const imageSrc = urlInput || uploadedBannerDataUrl;
    if (!imageSrc) {
        showAdminToast("Please enter an image URL or select a photo.");
        return;
    }

    if (adminBannersList.length >= 5) {
        const oldest = adminBannersList.pop();
        if (oldest && oldest.id) {
            await fetch(`${ADMIN_FIREBASE_URL}/dashboardBanners/${oldest.id}.json`, { method: 'DELETE' }).catch(() => {});
        }
    }

    const id = "bn_" + Date.now();
    const bannerObj = { id, caption, image: imageSrc };

    await fetch(`${ADMIN_FIREBASE_URL}/dashboardBanners/${id}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bannerObj)
    });

    uploadedBannerDataUrl = "";
    document.getElementById('adminBannerPreviewBox')?.classList.add('hidden');
    e.target.reset();
    showAdminToast("Banner published to all users");
    fullAdminSync();
}

async function deleteAdminBanner(id) {
    await fetch(`${ADMIN_FIREBASE_URL}/dashboardBanners/${id}.json`, { method: 'DELETE' });
    showAdminToast("Banner removed");
    fullAdminSync();
}

function fillDepositEditForm(encodedName) {
    const name = decodeURIComponent(encodedName);
    document.getElementById('depMethodNameInput').value = name;
    document.getElementById('depMethodNumberInput').value = adminDepositMap[name] || '';
    document.getElementById('depMethodNumberInput').focus();
}

function renderDepositMethods() {
    const box = document.getElementById('adminDepositMethodsList');
    if (!box) return;
    const entries = Object.entries(adminDepositMap);
    if (entries.length === 0) {
        box.innerHTML = `<p style="color:#94a3b8; font-size:12px;">No deposit numbers set.</p>`;
        return;
    }
    box.innerHTML = entries.map(([method, num]) => {
        const enc = encodeURIComponent(method);
        return `
            <div class="item-card">
                <div>
                    <strong>${method}</strong>
                    <span>${num}</span>
                </div>
                <div class="action-row">
                    <button type="button" class="btn-sm btn-credit" onclick="fillDepositEditForm('${enc}')">Edit</button>
                    <button type="button" class="btn-sm btn-reject" onclick="deleteDepositMethod('${enc}')">Delete</button>
                </div>
            </div>
        `;
    }).join('');
}

async function saveDepositNumberMethod(e) {
    e.preventDefault();
    const name = cleanBrandText(document.getElementById('depMethodNameInput').value.trim());
    const num = cleanBrandText(document.getElementById('depMethodNumberInput').value.trim());
    if (!name || !num) return;

    adminDepositMap[name] = num;
    await fetch(`${ADMIN_FIREBASE_URL}/depositNumbers.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(adminDepositMap)
    });

    e.target.reset();
    showAdminToast("Deposit account & number updated");
    renderDepositMethods();
}

async function deleteDepositMethod(encodedName) {
    const name = decodeURIComponent(encodedName);
    delete adminDepositMap[name];
    await fetch(`${ADMIN_FIREBASE_URL}/depositNumbers.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(adminDepositMap)
    });
    showAdminToast("Removed");
    renderDepositMethods();
}

function renderAdminOffers() {
    const box = document.getElementById('adminOffersList');
    if (!box) return;
    if (adminOffersList.length === 0) {
        box.innerHTML = `<p style="color:#94a3b8; font-size:12px;">No offers or alerts published yet.</p>`;
        return;
    }
    box.innerHTML = adminOffersList.map(o => {
        const kindLabel = o.kind === 'alert' ? '⚠️ Alert' : (o.kind === 'notice' ? '📢 Notice' : '🎁 Offer');
        return `
            <div class="item-card">
                <div>
                    <strong>${kindLabel}: ${o.title} ${o.code ? `(${o.code})` : ''}</strong>
                    <span>${parseFloat(o.bonusAmount || 0) > 0 ? `Bonus: ${fmtAmt(o.bonusAmount)} • ` : ''}${o.desc}</span>
                </div>
                <button type="button" class="btn-sm btn-reject" onclick="deleteAdminOffer('${o.id}')">Delete</button>
            </div>
        `;
    }).join('');
}

async function createAdminOffer(e) {
    e.preventDefault();
    const kind = document.getElementById('offerKindSelect').value || 'offer';
    const title = cleanBrandText(document.getElementById('offerTitleInput').value.trim());
    const code = document.getElementById('offerCodeInput').value.trim().toUpperCase();
    const bonusAmount = parseFloat(document.getElementById('offerBonusInput').value || 0);
    const desc = cleanBrandText(document.getElementById('offerDescInput').value.trim());
    const id = Date.now();

    const offerObj = {
        id,
        kind,
        title,
        code,
        bonusAmount: isNaN(bonusAmount) ? 0 : bonusAmount,
        desc,
        dateStr: new Date().toLocaleDateString('bn-BD')
    };

    await fetch(`${ADMIN_FIREBASE_URL}/offers/offer_${id}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(offerObj)
    });

    e.target.reset();
    showAdminToast("Published to all users");
    fullAdminSync();
}

async function deleteAdminOffer(id) {
    await fetch(`${ADMIN_FIREBASE_URL}/offers/offer_${id}.json`, {
        method: 'DELETE'
    });
    showAdminToast("Deleted");
    fullAdminSync();
}

function renderAdminSupport() {
    const box = document.getElementById('adminSupportList');
    if (!box) return;
    if (adminSupportList.length === 0) {
        box.innerHTML = `<p style="color:#94a3b8; font-size:12px;">No customer support messages yet.</p>`;
        return;
    }

    box.innerHTML = adminSupportList.slice(0, 80).map((s, idx) => `
        <div class="support-card">
            <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                <strong>👤 ${s.userName || 'User'} (${s.userAccountNumber || 'N/A'}) • <small>${s.userPhone || ''}</small></strong>
                <small style="color:#94a3b8;">${s.dateStr || ''} ${s.timeStr || ''}</small>
            </div>
            <p style="margin-top:6px; color:#f8fafc; font-size:13px;">💬 ${s.message}</p>
            ${s.reply ? `<p style="margin-top:6px; color:#34d399; font-size:12px; font-weight:700;">✅ Replied: ${s.reply}</p>` : ''}
            <div class="support-reply-row">
                <input type="text" id="supReplyInput_${idx}" value="${s.reply || ''}" placeholder="Write reply to send to user notifications...">
                <button type="button" class="btn-sm btn-approve" onclick="sendSupportReply(${idx})">Send Reply</button>
            </div>
        </div>
    `).join('');
}

async function sendSupportReply(idx) {
    const ticket = adminSupportList[idx];
    const replyText = cleanBrandText((document.getElementById(`supReplyInput_${idx}`)?.value || '').trim());
    if (!ticket || !replyText) return;

    ticket.reply = replyText;
    ticket.repliedAt = Date.now();

    await fetch(`${ADMIN_FIREBASE_URL}/supportTickets/sup_${ticket.id}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ticket)
    });

    sendAdminTelegram(`🎧 <b>সাপোর্ট রিপ্লাই পাঠানো হয়েছে (${ADMIN_BRAND_SHORT})!</b>\n👤 ইউজার: ${ticket.userName} (${ticket.userAccountNumber || 'N/A'})\n📱 নম্বর: ${ticket.userPhone}\n💬 রিপ্লাই: ${replyText}`);
    showAdminToast("Reply sent to user notifications");
    fullAdminSync();
}

document.addEventListener('DOMContentLoaded', () => {
    if (sessionStorage.getItem('agl_admin_auth') === '1') {
        document.getElementById('adminLoginOverlay').classList.add('hidden');
        document.getElementById('adminDashboard').classList.remove('hidden');
        fullAdminSync();
    }
});
