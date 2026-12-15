let allStocks = [], currentMarket = 'all', accountMode = 'demo';
const fmtVol = v => !v ? '--' : v >= 1e6 ? (v/1e6).toFixed(2)+'M' : v >= 1e3 ? (v/1e3).toFixed(1)+'K' : v;
const uKey = k => `${(JSON.parse(localStorage.getItem('current_user')||'{"email":"g"}')).email}_${accountMode}_${k}`;
const favKey = () => `${(JSON.parse(localStorage.getItem('current_user')||'{"email":"g"}')).email}_favs`;

function getWallet() {
    let w = JSON.parse(localStorage.getItem(uKey('wallet')) || 'null');
    if (!w) {
        w = accountMode === 'demo'
            ? { sar: 100000, usd: 25000, holdings: {}, history: [] }
            : { sar: 0, usd: 0, holdings: {}, history: [] };
        localStorage.setItem(uKey('wallet'), JSON.stringify(w));
    }
    return w;
}

window.switchAccountMode = function(mode) {
    accountMode = mode;
    const isDemo = mode === 'demo';
    document.getElementById('btn-mode-demo').style.background = isDemo ? '#10b981' : 'transparent';
    document.getElementById('btn-mode-demo').style.color = isDemo ? '#060913' : '#94a3b8';
    document.getElementById('btn-mode-live').style.background = !isDemo ? '#38bdf8' : 'transparent';
    document.getElementById('btn-mode-live').style.color = !isDemo ? '#060913' : '#94a3b8';
    renderPortfolio();
};

async function initApp() {
    try {
        const res = await fetch('prices.json?t=' + Date.now());
        const data = await res.json();
        document.getElementById('last-updated').textContent = 'آخر تحديث: ' + (data.updated_at || '');
        const idxBar = document.getElementById('indices-bar');
        if (data.indices && data.indices.length) {
            idxBar.innerHTML = data.indices.map(i => `<div class="index-item"><strong>${i.name}:</strong> <span dir="ltr">${i.price.toLocaleString()}</span> <span style="color:${i.change>=0?'#10b981':'#ef4444'}" dir="ltr">(${i.change>=0?'+':''}${i.change_percent}%)</span></div>`).join('');
        }
        allStocks = data.stocks || [];
        const opts = allStocks.map(s => `<option value="${s.symbol}">${s.name} (${s.price} ${s.currency})</option>`).join('');
        if (document.getElementById('port-symbol')) document.getElementById('port-symbol').innerHTML = opts;
        if (document.getElementById('calc-symbol')) document.getElementById('calc-symbol').innerHTML = opts;
        injectAccountSwitcher();
        renderStocks();
        renderPortfolio();
    } catch (e) { document.getElementById('last-updated').textContent = 'بانتظار تحديث البيانات'; }
}

function injectAccountSwitcher() {
    const header = document.querySelector('.top-header');
    if (header && !document.getElementById('acc-switcher')) {
        const div = document.createElement('div');
        div.id = 'acc-switcher';
        div.style.cssText = 'display:flex;background:rgba(6,9,19,0.9);border:1px solid rgba(56,189,248,0.3);border-radius:10px;padding:3px;gap:4px;';
        div.innerHTML = `
            <button type="button" id="btn-mode-demo" onclick="switchAccountMode('demo')" style="background:#10b981;color:#060913;border:none;padding:6px 14px;border-radius:8px;font-weight:bold;cursor:pointer;">🟢 حساب تجريبي</button>
            <button type="button" id="btn-mode-live" onclick="switchAccountMode('live')" style="background:transparent;color:#94a3b8;border:none;padding:6px 14px;border-radius:8px;font-weight:bold;cursor:pointer;">🔵 حساب أساسي</button>
        `;
        header.insertBefore(div, header.children[1]);
    }
}
function filterMarket(m, btn) {
    currentMarket = m;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('market-view').style.display = (m==='portfolio'||m==='calc') ? 'none' : 'block';
    document.getElementById('portfolio-view').style.display = m==='portfolio' ? 'block' : 'none';
    document.getElementById('calc-view').style.display = m==='calc' ? 'block' : 'none';
    if (m==='portfolio') renderPortfolio(); else if (m!=='calc') renderStocks();
}

function toggleFav(e, sym) {
    e.stopPropagation();
    let favs = JSON.parse(localStorage.getItem(favKey()) || '[]');
    favs = favs.includes(sym) ? favs.filter(x => x !== sym) : [...favs, sym];
    localStorage.setItem(favKey(), JSON.stringify(favs));
    renderStocks();
}

function quickBuy(e, sym) {
    e.stopPropagation();
    const tabs = document.querySelectorAll('.tab-btn');
    if (tabs[5]) filterMarket('portfolio', tabs[5]);
    if (document.getElementById('port-symbol')) document.getElementById('port-symbol').value = sym;
    if (document.getElementById('port-qty')) document.getElementById('port-qty').focus();
}

function renderStocks() {
    const grid = document.getElementById('stocks-grid');
    const q = document.getElementById('search-input').value.toLowerCase();
    const favs = JSON.parse(localStorage.getItem(favKey()) || '[]');
    const list = allStocks.filter(s => (currentMarket!=='fav'||favs.includes(s.symbol)) && (currentMarket==='all'||currentMarket==='fav'||s.market===currentMarket) && (s.name.toLowerCase().includes(q)||s.symbol.toLowerCase().includes(q)));
    grid.innerHTML = list.map(s => {
        const ch = s.change??0, pct = s.change_percent??0, cls = ch>0?'up':ch<0?'down':'neutral', sign = ch>0?'+':'', arr = ch>0?'▲':ch<0?'▼':'▬';
        const low = s.low??s.price, high = s.high??s.price, bar = high>low ? Math.min(100,Math.max(0,((s.price-low)/(high-low))*100)) : 50;
        return `<div class="card" onclick="openChart('${s.symbol}')"><div class="card-header"><div><div class="stock-name"><span onclick="toggleFav(event,'${s.symbol}')" style="margin-left:6px;">${favs.includes(s.symbol)?'⭐':'☆'}</span>${s.name}</div><div class="stock-symbol">${s.symbol}</div></div><div class="badge ${cls}">${arr} ${sign}${ch} (${sign}${pct}%)</div></div><div class="price-row"><span class="main-price">${s.price}</span><span class="currency">${s.currency}</span></div><div class="range-box"><div class="range-labels"><span>أدنى: ${low}</span><span>أعلى: ${high}</span></div><div class="range-bar"><div class="range-fill" style="width:${bar}%"></div></div></div><div class="card-footer"><span>السابق: <strong>${s.prev_price??'--'}</strong></span><button type="button" onclick="quickBuy(event,'${s.symbol}')" style="background:#10b981;color:#fff;border:none;padding:4px 10px;border-radius:6px;cursor:pointer;font-weight:bold;">⚡ شراء/بيع</button><span class="chart-hint">📈 الشارت</span></div></div>`;
    }).join('');
}

window.depositFunds = function() {
    const amt = parseFloat(document.getElementById('dep-amount').value);
    const curr = document.getElementById('dep-currency').value;
    const method = document.getElementById('dep-method').value;
    if (!amt || amt <= 0) return alert('الرجاء إدخال مبلغ صحيح للإيداع');
    const w = getWallet();
    if (curr === 'SAR') w.sar = +(w.sar + amt).toFixed(2);
    else w.usd = +(w.usd + amt).toFixed(2);
    localStorage.setItem(uKey('wallet'), JSON.stringify(w));
    document.getElementById('dep-amount').value = '';
    alert(`✅ تم إيداع ${amt.toLocaleString()} ${curr} بنجاح في حسابك الأساسي عبر (${method})!`);
    renderPortfolio();
};

function addPortfolioItem(isSell = false) {
    const sym = document.getElementById('port-symbol').value;
    const qty = parseInt(document.getElementById('port-qty').value);
    const s = allStocks.find(x => x.symbol === sym);
    if (!s || !qty || qty <= 0) return alert('الرجاء إدخال كمية صحيحة');

    const w = getWallet();
    const total = +(s.price * qty).toFixed(2);
    const isSar = s.currency === 'SAR';

    if (!isSell) {
        const bal = isSar ? w.sar : w.usd;
        if (total > bal) return alert(`رصيدك غير كافٍ في الحساب ${accountMode==='demo'?'التجريبي':'الأساسي'}! المتوفر: ${bal} ${s.currency}`);
        if (isSar) w.sar = +(w.sar - total).toFixed(2); else w.usd = +(w.usd - total).toFixed(2);
        const h = w.holdings[sym] || { qty: 0, avg: 0 };
        w.holdings[sym] = { qty: h.qty + qty, avg: +(((h.qty * h.avg) + total) / (h.qty + qty)).toFixed(2) };
        alert(`✅ تم شراء ${qty} سهم في ${s.name} بسعر ${s.price}`);
    } else {
        const h = w.holdings[sym];
        if (!h || h.qty < qty) return alert(`لا تملك كمية كافية للبيع! تملك: ${h ? h.qty : 0}`);
        if (isSar) w.sar = +(w.sar + total).toFixed(2); else w.usd = +(w.usd + total).toFixed(2);
        h.qty -= qty;
        if (h.qty === 0) delete w.holdings[sym];
        alert(`✅ تم بيع ${qty} سهم في ${s.name} وإضافة ${total} ${s.currency} لرصيدك`);
    }
    localStorage.setItem(uKey('wallet'), JSON.stringify(w));
    document.getElementById('port-qty').value = '';
    renderPortfolio();
}

function renderPortfolio() {
    const w = getWallet();
    const portView = document.getElementById('portfolio-view');

    // إنشاء صندوق الإيداع للحساب الأساسي أو شريط الحالة للحساب التجريبي
    let actionBox = document.getElementById('account-action-box');
    if (!actionBox && portView) {
        actionBox = document.createElement('div');
        actionBox.id = 'account-action-box';
        portView.insertBefore(actionBox, portView.firstChild);
    }

    if (accountMode === 'live') {
        actionBox.innerHTML = `
            <div style="background:linear-gradient(135deg, rgba(56,189,248,0.15), rgba(19,26,42,0.9));padding:18px;border-radius:14px;border:1px solid #38bdf8;margin-bottom:20px;">
                <h3 style="margin:0 0 12px;color:#38bdf8;">💳 إضافة أموال (إيداع في الحساب الأساسي)</h3>
                <div class="form-row">
                    <input type="number" id="dep-amount" class="login-input" placeholder="المبلغ المراد إيداعه" min="1">
                    <select id="dep-currency"><option value="SAR">ريال سعودي (SAR)</option><option value="USD">دولار أمريكي (USD)</option></select>
                    <select id="dep-method"><option value="مدى (mada)">بطاقة مدى (mada)</option><option value="Apple Pay">Apple Pay</option><option value="تحويل بنكي">تحويل بنكي</option></select>
                    <button type="button" class="login-btn" onclick="depositFunds()">➕ إيداع الرصيد الآن</button>
                </div>
            </div>`;
    } else {
        actionBox.innerHTML = `
            <div style="background:rgba(16,185,129,0.12);padding:14px 18px;border-radius:12px;border:1px solid rgba(16,185,129,0.4);margin-bottom:20px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
                <span style="color:#10b981;font-weight:bold;">🟢 أنت تتداول الآن في الحساب التجريبي (أموال وهمية للتدريب)</span>
                <button type="button" onclick="localStorage.removeItem(uKey('wallet'));renderPortfolio();" style="background:#10b981;color:#060913;border:none;padding:6px 12px;border-radius:8px;font-weight:bold;cursor:pointer;">🔄 تجديد الرصيد الوهمي</button>
            </div>`;
    }

    if (document.getElementById('port-buy')) document.getElementById('port-buy').style.display = 'none';
    const addBtn = document.querySelector('#portfolio-view .form-row .login-btn:last-of-type');
    if (addBtn && addBtn.id !== 'buy-exec-btn' && !addBtn.onclick.toString().includes('depositFunds')) {
        addBtn.id = 'buy-exec-btn';
        addBtn.textContent = '🟢 تنفيذ شراء';
        addBtn.style.background = '#10b981';
        if (!document.getElementById('sell-btn-dyn')) {
            const sb = document.createElement('button');
            sb.id = 'sell-btn-dyn';
            sb.type = 'button';
            sb.className = 'login-btn';
            sb.style.background = '#ef4444';
            sb.textContent = '🔴 تنفيذ بيع';
            sb.onclick = () => addPortfolioItem(true);
            addBtn.parentNode.appendChild(sb);
        }
    }

    let stkSar = 0, stkUsd = 0;
    document.getElementById('port-list').innerHTML = Object.entries(w.holdings).map(([sym, h]) => {
        const s = allStocks.find(x => x.symbol === sym) || { name: sym, price: h.avg, currency: 'SAR' };
        const val = s.price * h.qty, cost = h.avg * h.qty, pl = val - cost, pct = ((pl / cost) * 100).toFixed(2);
        if (s.currency === 'SAR') stkSar += val; else stkUsd += val;
        return `<tr style="border-bottom:1px solid rgba(255,255,255,0.06);"><td><strong>${s.name}</strong></td><td>${h.qty}</td><td>${h.avg}</td><td>${s.price}</td><td style="color:${pl>=0?'#10b981':'#ef4444'};direction:ltr;font-weight:bold;">${pl>=0?'+':''}${pl.toFixed(2)} (${pct}%)</td><td>-</td></tr>`;
    }).join('') || '<tr><td colspan="6" style="text-align:center;padding:20px;color:#94a3b8;">لا توجد أسهم في هذا الحساب حالياً</td></tr>';

    const modeLabel = accountMode === 'demo' ? '(تجريبي)' : '(أساسي)';
    document.getElementById('port-summary').innerHTML = `
        <div class="card"><div>🇸🇦 الرصيد السعودي ${modeLabel}</div><div class="main-price" style="font-size:1.3rem;color:#38bdf8;">${w.sar.toLocaleString()} SAR</div><div style="font-size:0.85rem;color:#94a3b8;">قيمة الأسهم: ${stkSar.toFixed(2)} SAR</div></div>
        <div class="card"><div>🇺🇸 الرصيد الأمريكي ${modeLabel}</div><div class="main-price" style="font-size:1.3rem;color:#4ade80;">${w.usd.toLocaleString()} USD</div><div style="font-size:0.85rem;color:#94a3b8;">قيمة الأسهم: ${stkUsd.toFixed(2)} USD</div></div>
    `;
}

function calculateAverage() {
    const s = allStocks.find(x=>x.symbol===document.getElementById('calc-symbol').value);
