let allStocks = [], currentMarket = 'all';
const fmtVol = v => !v ? '--' : v >= 1e6 ? (v/1e6).toFixed(2)+'M' : v >= 1e3 ? (v/1e3).toFixed(1)+'K' : v;
const uKey = k => `${(JSON.parse(localStorage.getItem('current_user')||'{"email":"g"}')).email}_${k}`;

function getWallet() {
    let w = JSON.parse(localStorage.getItem(uKey('wallet')) || 'null');
    if (!w) {
        w = { sar: 100000, usd: 25000, holdings: {}, history: [] };
        localStorage.setItem(uKey('wallet'), JSON.stringify(w));
    }
    return w;
}

function saveWallet(w) {
    localStorage.setItem(uKey('wallet'), JSON.stringify(w));
}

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
        document.getElementById('trade-symbol').innerHTML = opts;
        document.getElementById('calc-symbol').innerHTML = opts;
        renderStocks();
        renderPortfolio();
    } catch (e) { document.getElementById('last-updated').textContent = 'بانتظار تحديث البيانات'; }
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
    let favs = JSON.parse(localStorage.getItem(uKey('favs')) || '[]');
    favs = favs.includes(sym) ? favs.filter(x => x !== sym) : [...favs, sym];
    localStorage.setItem(uKey('favs'), JSON.stringify(favs));
    renderStocks();
}

function quickTrade(e, sym) {
    e.stopPropagation();
    const portBtn = document.querySelectorAll('.tab-btn')[5];
    filterMarket('portfolio', portBtn);
    document.getElementById('trade-symbol').value = sym;
    document.getElementById('trade-qty').focus();
}

function getSignal(s) {
    const c = s.closes || [s.price], max = Math.max(...c), min = Math.min(...c);
    if (s.price >= max * 0.98) return '<span style="color:#10b981">🔥 قرب القمة</span>';
    if (s.price <= min * 1.02) return '<span style="color:#38bdf8">💎 قرب القاع</span>';
    if (s.change_percent > 1.5) return '<span style="color:#10b981">🚀 زخم صاعد</span>';
    if (s.change_percent < -1.5) return '<span style="color:#ef4444">⚠️ تراجع</span>';
    return '<span style="color:#94a3b8">⚖️ مستقر</span>';
}

function renderStocks() {
    const grid = document.getElementById('stocks-grid');
    const q = document.getElementById('search-input').value.toLowerCase();
    const favs = JSON.parse(localStorage.getItem(uKey('favs')) || '[]');
    const list = allStocks.filter(s => (currentMarket!=='fav'||favs.includes(s.symbol)) && (currentMarket==='all'||currentMarket==='fav'||s.market===currentMarket) && (s.name.toLowerCase().includes(q)||s.symbol.toLowerCase().includes(q)));
    grid.innerHTML = list.map(s => {
        const ch = s.change??0, pct = s.change_percent??0, cls = ch>0?'up':ch<0?'down':'neutral', sign = ch>0?'+':'', arr = ch>0?'▲':ch<0?'▼':'▬';
        const low = s.low??s.price, high = s.high??s.price, bar = high>low ? Math.min(100,Math.max(0,((s.price-low)/(high-low))*100)) : 50;
        return `<div class="card" onclick="openChart('${s.symbol}')"><div class="card-header"><div><div class="stock-name"><span onclick="toggleFav(event,'${s.symbol}')" style="margin-left:6px;">${favs.includes(s.symbol)?'⭐':'☆'}</span>${s.name}</div><div class="stock-symbol">${s.symbol} • ${getSignal(s)}</div></div><div class="badge ${cls}">${arr} ${sign}${ch} (${sign}${pct}%)</div></div><div class="price-row"><span class="main-price">${s.price}</span><span class="currency">${s.currency}</span></div><div class="range-box"><div class="range-labels"><span>أدنى: ${low}</span><span>أعلى: ${high}</span></div><div class="range-bar"><div class="range-fill" style="width:${bar}%"></div></div></div><div class="card-footer"><span>السابق: <strong>${s.prev_price??'--'}</strong></span><button type="button" onclick="quickTrade(event,'${s.symbol}')" style="background:rgba(16,185,129,0.15);color:#10b981;border:1px solid rgba(16,185,129,0.4);padding:3px 10px;border-radius:6px;cursor:pointer;font-weight:bold;">⚡ تداول</button><span class="chart-hint">📈 الشارت</span></div></div>`;
    }).join('');
}

function executeTrade(type) {
    const sym = document.getElementById('trade-symbol').value;
    const qty = parseInt(document.getElementById('trade-qty').value);
    const msg = document.getElementById('trade-msg');
    const s = allStocks.find(x => x.symbol === sym);
    if (!s || !qty || qty <= 0) {
        msg.textContent = 'الرجاء إدخال كمية صحيحة (1 فأكثر)';
        msg.style.color = '#ef4444';
        return;
    }

    const w = getWallet();
    const total = +(s.price * qty).toFixed(2);
    const isSar = s.currency === 'SAR';

    if (type === 'buy') {
        const bal = isSar ? w.sar : w.usd;
        if (total > bal) {
            msg.textContent = `رصيدك النقدي غير كافٍ! المطلوب ${total} ${s.currency} والمتوفر ${bal.toFixed(2)}`;
            msg.style.color = '#ef4444';
            return;
        }
        if (isSar) w.sar = +(w.sar - total).toFixed(2); else w.usd = +(w.usd - total).toFixed(2);

        const curHold = w.holdings[sym] || { qty: 0, avg: 0 };
        const newQty = curHold.qty + qty;
        const newAvg = +(((curHold.qty * curHold.avg) + total) / newQty).toFixed(2);
        w.holdings[sym] = { qty: newQty, avg: newAvg };
        w.history.unshift({ date: new Date().toLocaleTimeString('ar-SA'), type: 'شراء', name: s.name, qty, price: s.price, total, currency: s.currency });
        msg.textContent = `✅ تم تنفيذ أمر شراء ${qty} سهم في ${s.name} بنجاح!`;
        msg.style.color = '#10b981';
    } else {
        const curHold = w.holdings[sym];
        if (!curHold || curHold.qty < qty) {
            msg.textContent = `لا تملك كمية كافية للبيع! تملك حالياً ${curHold ? curHold.qty : 0} سهم`;
            msg.style.color = '#ef4444';
            return;
        }
        if (isSar) w.sar = +(w.sar + total).toFixed(2); else w.usd = +(w.usd + total).toFixed(2);
        curHold.qty -= qty;
        if (curHold.qty === 0) delete w.holdings[sym];
        w.history.unshift({ date: new Date().toLocaleTimeString('ar-SA'), type: 'بيع', name: s.name, qty, price: s.price, total, currency: s.currency });
        msg.textContent = `✅ تم تنفيذ أمر بيع ${qty} سهم في ${s.name} وإضافة المبلغ لرصيدك!`;
        msg.style.color = '#38bdf8';
    }

    saveWallet(w);
    document.getElementById('trade-qty').value = '';
    renderPortfolio();
}

function resetWallet() {
    if (confirm('هل تريد إعادة ضبط محفظتك الافتراضية إلى 100,000 ريال و 25,000 دولار؟')) {
        localStorage.removeItem(uKey('wallet'));
        renderPortfolio();
    }
}

function renderPortfolio() {
    const w = getWallet();
    let stkSar = 0, stkUsd = 0;
    const rows = Object.entries(w.holdings).map(([sym, h]) => {
        const s = allStocks.find(x => x.symbol === sym) || { name: sym, price: h.avg, currency: 'SAR' };
        const val = s.price * h.qty, cost = h.avg * h.qty, pl = val - cost, pct = ((pl / cost) * 100).toFixed(2);
        if (s.currency === 'SAR') stkSar += val; else stkUsd += val;
        return `<tr style="border-bottom:1px solid rgba(255,255,255,0.06);"><td><strong>${s.name}</strong><br><small style="color:#94a3b8">${sym}</small></td><td>${h.qty}</td><td>${h.avg}</td><td>${s.price}</td><td style="color:${pl>=0?'#10b981':'#ef4444'};direction:ltr;font-weight:bold;">${pl>=0?'+':''}${pl.toFixed(2)} (${pct}%)</td></tr>`;
    }).join('') || '<tr><td colspan="5" style="text-align:center;padding:20px;color:#94a3b8;">لا تملك أسهماً حالياً، ابدأ بشراء أول سهم من الأعلى!</td></tr>';

    document.getElementById('port-list').innerHTML = rows;
    document.getElementById('port-summary').innerHTML = `
        <div class="card"><div>🇸🇦 الكاش السعودي المتاح</div><div class="main-price" style="font-size:1.3rem;color:#38bdf8;">${w.sar.toLocaleString()} SAR</div><div style="font-size:0.85rem;color:#94a3b8;">قيمة الأسهم: ${stkSar.toFixed(2)} SAR</div></div>
        <div class="card"><div>🇺🇸 الكاش الأمريكي المتاح</div><div class="main-price" style="font-size:1.3rem;color:#4ade80;">${w.usd.toLocaleString()} USD</div><div style="font-size:0.85rem;color:#94a3b8;">قيمة الأسهم: ${stkUsd.toFixed(2)} USD</div></div>
    `;

    document.getElementById('trade-history').innerHTML = w.history.slice(0, 10).map(t => `
        <tr style="border-bottom:1px solid rgba(255,255,255,0.06);">
            <td style="color:${t.type==='شراء'?'#10b981':'#ef4444'};font-weight:bold;">${t.type}</td>
            <td>${t.name}</td><td>${t.qty}</td><td>${t.price}</td><td>${t.total} ${t.currency}</td><td style="color:#94a3b8;font-size:0.8rem;">${t.date}</td>
        </tr>
    `).join('') || '<tr><td colspan="6" style="text-align:center;padding:15px;color:#94a3b8;">لا توجد عمليات منفذة بعد</td></tr>';
}

function calculateAverage() {
<body>
    <div id="login-screen">
        <div class="login-box">
            <h2 id="auth-title">📈 تسجيل الدخول</h2>
            <p id="auth-sub">أدخل بريدك الإلكتروني وكلمة المرور</p>
            <div id="name-group" style="display:none;"><input type="text" id="auth-name" class="login-input" placeholder="الاسم الكامل"></div>
            <input type="email" id="auth-email" class="login-input" placeholder="البريد الإلكتروني" dir="ltr">
            <input type="password" id="auth-pass" class="login-input" placeholder="كلمة المرور (6 أحرف فأكثر)" dir="ltr">
            <button type="button" class="login-btn" id="auth-submit" onclick="submitAuth()">دخول للمنصة</button>
            <div><span class="switch-link" id="auth-switch" onclick="toggleAuthMode()">مستخدم جديد؟ أنشئ حسابك الآن</span></div>
            <div id="auth-msg" class="login-msg"></div>
        </div>
    </div>

    <div id="app-content">
        <div class="indices-bar" id="indices-bar">جاري تحميل المؤشرات...</div>
        <div class="container">
            <div class="top-header">
                <h1>📊 منصة التداول والاستثمار المتكاملة</h1>
                <div class="user-bar"><span id="welcome-user" style="color:#38bdf8;font-weight:bold;"></span><button type="button" class="logout-btn" onclick="logoutUser()">تسجيل خروج</button></div>
            </div>
            <div class="update-time" id="last-updated">جاري التحديث...</div>
            <div class="tabs">
                <button type="button" class="tab-btn active" onclick="filterMarket('all',this)">الكل (30)</button>
                <button type="button" class="tab-btn" onclick="filterMarket('fav',this)">⭐ المفضلة</button>
                <button type="button" class="tab-btn" onclick="filterMarket('saudi',this)">السوق السعودي</button>
                <button type="button" class="tab-btn" onclick="filterMarket('us',this)">السوق الأمريكي</button>
                <button type="button" class="tab-btn" onclick="filterMarket('etf',this)">الصناديق</button>
                <button type="button" class="tab-btn" onclick="filterMarket('portfolio',this)">⚡ التداول والمحفظة</button>
                <button type="button" class="tab-btn" onclick="filterMarket('calc',this)">🧮 حاسبة التعديل</button>
            </div>
            <div id="market-view"><input type="text" class="search-box" id="search-input" placeholder="ابحث في 30 سهماً وصندوقاً..." oninput="renderStocks()"><div class="grid" id="stocks-grid"></div></div>
            <div id="portfolio-view" style="display:none;">
                <div class="grid" id="port-summary" style="margin-bottom:20px;"></div>
                <div style="background:var(--card);padding:20px;border-radius:16px;border:1px solid var(--border);margin-bottom:20px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
                        <h3 style="margin:0;color:var(--accent);">⚡ تنفيذ أمر تداول فوري (محفظة افتراضية)</h3>
                        <button type="button" onclick="resetWallet()" style="background:none;border:1px solid #94a3b8;color:#94a3b8;padding:4px 10px;border-radius:6px;cursor:pointer;font-size:0.8rem;">إعادة ضبط الرصيد</button>
                    </div>
                    <div class="form-row">
                        <select id="trade-symbol"></select>
                        <input type="number" id="trade-qty" class="login-input" placeholder="الكمية (عدد الأسهم)" min="1">
                        <button type="button" class="buy-btn" onclick="executeTrade('buy')">🟢 شراء (Buy)</button>
                        <button type="button" class="sell-btn" onclick="executeTrade('sell')">🔴 بيع (Sell)</button>
                    </div>
                    <div id="trade-msg" style="font-size:0.9rem;font-weight:bold;margin-top:8px;"></div>
                </div>
                <h3 style="color:var(--accent);">💼 الأسهم المملوكة حالياً</h3>
                <div style="overflow-x:auto;"><table><thead><tr><th>السهم</th><th>الكمية</th><th>متوسط التكلفة</th><th>السعر الحالي</th><th>الربح / الخسارة</th></tr></thead><tbody id="port-list"></tbody></table></div>
                <h3 style="color:var(--accent);">📜 سجل آخر الأوامر المنفذة</h3>
                <div style="overflow-x:auto;"><table><thead><tr><th>النوع</th><th>السهم</th><th>الكمية</th><th>سعر التنفيذ</th><th>الإجمالي</th><th>الوقت</th></tr></thead><tbody id="trade-history"></tbody></table></div>
            </div>
            <div id="calc-view" style="display:none;"><div style="background:var(--card);padding:20px;border-radius:14px;border:1px solid var(--border);max-width:500px;margin:0 auto;"><h3 style="margin-top:0;color:var(--accent);">🧮 حاسبة تعديل متوسط التكلفة</h3><select id="calc-symbol"></select><input type="number" id="calc-old-qty" class="login-input" placeholder="الكمية الحالية"><input type="number" step="0.01" id="calc-old-price" class="login-input" placeholder="متوسط السعر الحالي"><input type="number" id="calc-new-qty" class="login-input" placeholder="الكمية الجديدة"><input type="number" step="0.01" id="calc-new-price" class="login-input" placeholder="سعر الشراء الجديد"><button type="button" class="login-btn" onclick="calculateAverage()">احسب المتوسط</button><div id="calc-result"></div></div></div>
        </div>
    </div>

    <div class="modal" id="chart-modal" onclick="if(event.target===this)closeChart()">
        <div class="modal-content">
            <div class="modal-header"><strong id="modal-title">الرسم البياني</strong><button type="button" class="close-btn" onclick="closeChart()">إغلاق ✕</button></div>
            <div id="tv-chart-container"></div>
        </div>
    </div>

    <script src="auth.js?v=21"></script>
    <script src="app.js?v=21"></script>
</body>
</html>
