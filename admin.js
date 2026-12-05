const ADMIN_FIREBASE_URL = "https://wallet-banking-default-rtdb.firebaseio.com/";
const ADMIN_BOT_TOKEN = "8898294688:AAH6ngVGDHwNJ1Fpri9OiNgd2nqCDvs9BFE";
const ADMIN_CHAT_ID = "7560607133";

const ADMIN_BRAND_FULL = "AUREX GLOBAL LEDGER";
const ADMIN_BRAND_SHORT = "AGL";
const ADMIN_ACC_PREFIX = "AGL-";

const ADMIN_ACCESS_USER = "admin@2026";
const ADMIN_ACCESS_PASS = "agl@2026";

let adminUsers = [];
let adminTransactions = [];
let adminBanned = [];
let adminDepositMap = {};
let adminOffersList = [];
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
    if (!user) return user;
    if (!user.accountNumber) {
        user.accountNumber = generateAGLAccount(adminUsers);
    } else if (/^WB-/i.test(user.accountNumber)) {
        user.accountNumber = user.accountNumber.replace(/^WB-/i, ADMIN_ACC_PREFIX);
    }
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
    txFilterTimer = setTimeout(renderAdminTransactions, 120);
}

function debouncedRenderUsers() {
    if (userFilterTimer) clearTimeout(userFilterTimer);
    userFilterTimer = setTimeout(renderAdminUsers, 120);
}

async function fullAdminSync() {
    try {
        const [uRes, tRes, bRes, dRes, oRes] = await Promise.all([
            fetch(`${ADMIN_FIREBASE_URL}/users.json`).then(r => r.json()),
            fetch(`${ADMIN_FIREBASE_URL}/transactions.json`).then(r => r.json()),
            fetch(`${ADMIN_FIREBASE_URL}/bannedEmails.json`).then(r => r.json()),
            fetch(`${ADMIN_FIREBASE_URL}/depositNumbers.json`).then(r => r.json()),
            fetch(`${ADMIN_FIREBASE_URL}/offers.json`).then(r => r.json())
        ]);

        adminUsers = uRes ? Object.values(uRes).map(normalizeUserAccount) : [];
        adminTransactions = tRes
            ? Object.values(tRes).reverse().map(tx => ({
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

        updateAdminStats();
        renderAdminTransactions();
        renderAdminUsers();
        renderDepositMethods();
        renderAdminOffers();
    } catch (err) {
        showAdminToast("Sync error. Check connection.");
    }
}

function updateAdminStats() {
    document.getElementById('statTotalUsers').innerText = adminUsers.length;
    document.getElementById('statPendingTx').innerText = adminTransactions.filter(t => t.status === 'Pending').length;
    document.getElementById('statActiveOffers').innerText = adminOffersList.length;
    document.getElementById('statBannedUsers').innerText = adminBanned.length;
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
    const tx = adminTransactions.find(t => t.id === txId);
    if (!tx || tx.status !== 'Pending') return;

    const uIdx = adminUsers.findIndex(u => u.phone === tx.userEmail);
    const user = uIdx !== -1 ? normalizeUserAccount(adminUsers[uIdx]) : null;
    const amt = parseFloat(tx.amount || 0);
    const fee = parseFloat(tx.fee || 0);

    if (decision === 'Approved' && user) {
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
        adminUsers[uIdx] = user;

        await fetch(`${ADMIN_FIREBASE_URL}/users/${sanitizeKey(user.phone)}.json`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(user)
        });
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
        return `
            <tr>
                <td><code>${u.accountNumber}</code></td>
                <td><strong>${u.name || 'User'}</strong><br><small>${u.phone || ''}</small></td>
                <td><strong>${curr} ${fmtAmt(u.totalBalance)}</strong></td>
                <td>${curr} ${fmtAmt(u.withdrawLimit)}</td>
                <td>
                    <div class="action-row">
                        <input type="number" step="0.01" id="adjAmt_${idx}" class="mini-input" placeholder="Amount">
                        <button type="button" class="btn-sm btn-credit" onclick="adjustUserBalance(${idx}, 'credit')">+ Add</button>
                        <button type="button" class="btn-sm btn-debit" onclick="adjustUserBalance(${idx}, 'debit')">- Deduct</button>
                        <input type="number" step="0.01" id="adjLim_${idx}" class="mini-input" placeholder="Limit">
                        <button type="button" class="btn-sm btn-approve" onclick="updateUserLimit(${idx})">Set Limit</button>
                    </div>
                </td>
                <td>
                    <button type="button" class="btn-sm btn-ban" onclick="toggleBanUser('${u.phone}')">${isBanned ? 'Unban' : 'Ban'}</button>
                </td>
            </tr>
        `;
    }).join('');
}

async function adjustUserBalance(idx, mode) {
    const user = normalizeUserAccount(adminUsers[idx]);
    const val = parseFloat(document.getElementById(`adjAmt_${idx}`)?.value || 0);
    if (!user || val <= 0) return;

    let bal = parseFloat(user.totalBalance || 0);
    bal = mode === 'credit' ? bal + val : Math.max(0, bal - val);
    user.totalBalance = bal;

    await fetch(`${ADMIN_FIREBASE_URL}/users/${sanitizeKey(user.phone)}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(user)
    });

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

    showAdminToast("Balance updated");
    fullAdminSync();
}

async function updateUserLimit(idx) {
    const user = normalizeUserAccount(adminUsers[idx]);
    const lim = parseFloat(document.getElementById(`adjLim_${idx}`)?.value);
    if (!user || isNaN(lim) || lim < 0) return;

    user.withdrawLimit = lim;
    await fetch(`${ADMIN_FIREBASE_URL}/users/${sanitizeKey(user.phone)}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(user)
    });

    showAdminToast("Withdraw limit updated");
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

function renderDepositMethods() {
    const box = document.getElementById('adminDepositMethodsList');
    if (!box) return;
    const entries = Object.entries(adminDepositMap);
    if (entries.length === 0) {
        box.innerHTML = `<p style="color:#94a3b8; font-size:12px;">No deposit numbers set.</p>`;
        return;
    }
    box.innerHTML = entries.map(([method, num]) => `
        <div class="item-card">
            <div>
                <strong>${method}</strong>
                <span>${num}</span>
            </div>
            <button type="button" class="btn-sm btn-reject" onclick="deleteDepositMethod('${encodeURIComponent(method)}')">Delete</button>
        </div>
    `).join('');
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
    showAdminToast("Deposit number saved");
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
        box.innerHTML = `<p style="color:#94a3b8; font-size:12px;">No offers created yet.</p>`;
        return;
    }
    box.innerHTML = adminOffersList.map(o => `
        <div class="item-card">
            <div>
                <strong>${o.title} (${o.code})</strong>
                <span>Bonus: ${fmtAmt(o.bonusAmount)} — ${o.desc}</span>
            </div>
            <button type="button" class="btn-sm btn-reject" onclick="deleteAdminOffer('${o.id}')">Delete</button>
        </div>
    `).join('');
}

async function createAdminOffer(e) {
    e.preventDefault();
    const title = cleanBrandText(document.getElementById('offerTitleInput').value.trim());
    const code = document.getElementById('offerCodeInput').value.trim().toUpperCase();
    const bonusAmount = parseFloat(document.getElementById('offerBonusInput').value || 0);
    const desc = cleanBrandText(document.getElementById('offerDescInput').value.trim());
    const id = Date.now();

    const offerObj = {
        id,
        title,
        code,
        bonusAmount,
        desc,
        dateStr: new Date().toLocaleDateString('bn-BD')
    };

    await fetch(`${ADMIN_FIREBASE_URL}/offers/offer_${id}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(offerObj)
    });

    e.target.reset();
    showAdminToast("Offer published");
    fullAdminSync();
}

async function deleteAdminOffer(id) {
    await fetch(`${ADMIN_FIREBASE_URL}/offers/offer_${id}.json`, {
        method: 'DELETE'
    });
    showAdminToast("Offer deleted");
    fullAdminSync();
}

document.addEventListener('DOMContentLoaded', () => {
    if (sessionStorage.getItem('agl_admin_auth') === '1') {
        document.getElementById('adminLoginOverlay').classList.add('hidden');
        document.getElementById('adminDashboard').classList.remove('hidden');
        fullAdminSync();
    }
});
