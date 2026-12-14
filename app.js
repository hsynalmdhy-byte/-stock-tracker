let allStocks = [];
let currentMarket = 'all';

function formatVol(v) {
    if (!v) return '--';
    if (v >= 1e6) return (v / 1e6).toFixed(2) + 'M';
    if (v >= 1e3) return (v / 1e3).toFixed(1) + 'K';
    return v;
}

function getUserKey(suffix) {
    const u = JSON.parse(localStorage.getItem('current_user') || '{"email":"guest"}');
    return `${u.email}_${suffix}`;
}

async function initApp() {
    try {
        const res = await fetch('prices.json?t=' + Date.now());
        const data = await res.json();
        document.getElementById('last-updated').textContent = 'آخر تحديث: ' + (data.updated_at || '');

        const idxBar = document.getElementById('indices-bar');
        if (data.indices && data.indices.length) {
            idxBar.innerHTML = data.indices.map(i => {
                const c = i.change > 0 ? '#10b981' : (i.change < 0 ? '#ef4444' : '#94a3b8');
                const s = i.change > 0 ? '+' : '';
                return `<div class="index-item"><strong>${i.name}:</strong> <span dir="ltr">${i.price.toLocaleString()}</span> <span style="color:${c}" dir="ltr">(${s}${i.change_percent}%)</span></div>`;
            }).join('');
        } else {
            idxBar.style.display = 'none';
        }

        allStocks = data.stocks || [];
        populateCalcSelect();
        renderStocks();
        renderPortfolio();
    } catch (e) {
        document.getElementById('last-updated').textContent = 'في انتظار تشغيل التحديث من Actions';
    }
}

function filterMarket(m, btn) {
    currentMarket = m;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    
    document.getElementById('market-view').style.display = (m === 'portfolio' || m === 'calc') ? 'none' : 'block';
    document.getElementById('portfolio-view').style.display = (m === 'portfolio') ? 'block' : 'none';
    document.getElementById('calc-view').style.display = (m === 'calc') ? 'block' : 'none';
    
    if (m === 'portfolio') renderPortfolio();
    else if (m !== 'calc') renderStocks();
}

function toggleFav(e, sym) {
    e.stopPropagation();
    let favs = JSON.parse(localStorage.getItem(getUserKey('favs')) || '[]');
    if (favs.includes(sym)) favs = favs.filter(x => x !== sym);
    else favs.push(sym);
    localStorage.setItem(getUserKey('favs'), JSON.stringify(favs));
    renderStocks();
}

function getSmartSignal(s) {
    const closes = s.closes || [s.price];
    const max = Math.max(...closes);
    const min = Math.min(...closes);
    if (s.price >= max * 0.98) return { text: '🔥 قرب قمة الشهر', color: '#10b981' };
    if (s.price <= min * 1.02) return { text: '💎 قرب قاع الشهر', color: '#38bdf8' };
    if (s.change_percent > 1.5) return { text: '🚀 زخم شرائي', color: '#10b981' };
    if (s.change_percent < -1.5) return { text: '⚠️ ضغط بيعي', color: '#ef4444' };
    return { text: '⚖️ تذبذب مستقر', color: '#94a3b8' };
}

function renderStocks() {
    const grid = document.getElementById('stocks-grid');
    const q = document.getElementById('search-input').value.toLowerCase();
    const favs = JSON.parse(localStorage.getItem(getUserKey('favs')) || '[]');

    const list = allStocks.filter(s => {
        if (currentMarket === 'fav' && !favs.includes(s.symbol)) return false;
        if (currentMarket !== 'all' && currentMarket !== 'fav' && s.market !== currentMarket) return false;
        return s.name.toLowerCase().includes(q) || s.symbol.toLowerCase().includes(q);
    });

    if (!list.length) {
        grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px;color:#94a3b8;">لا توجد أسهم مطابقة حالياً</div>';
        return;
    }

    grid.innerHTML = list.map(s => {
        const ch = s.change ?? 0;
        const pct = s.change_percent ?? 0;
        const cls = ch > 0 ? 'up' : (ch < 0 ? 'down' : 'neutral');
        const sign = ch > 0 ? '+' : '';
        const arr = ch > 0 ? '▲' : (ch < 0 ? '▼' : '▬');
        const low = s.low ?? s.price;
        const high = s.high ?? s.price;
        const bar = high > low ? Math.min(100, Math.max(0, ((s.price - low) / (high - low)) * 100)) : 50;
        const isFav = favs.includes(s.symbol);
        const sig = getSmartSignal(s);

        return `<div class="card" onclick="openChart('${s.symbol}')">
            <div class="card-header">
                <div>
                    <div class="stock-name">
                        <span onclick="toggleFav(event,'${s.symbol}')" style="cursor:pointer;font-size:1.2rem;margin-left:6px;">${isFav ? '⭐' : '☆'}</span>
                        ${s.name}
                    </div>
                    <div class="stock-symbol">${s.symbol} • <span style="color:${sig.color}">${sig.text}</span></div>
                </div>
                <div class="badge ${cls}">${arr} ${sign}${ch} (${sign}${pct}%)</div>
            </div>
            <div class="price-row"><span class="main-price">${s.price}</span><span class="currency">${s.currency}</span></div>
            <div class="range-box"><div class="range-labels"><span>أدنى: ${low}</span><span>أعلى: ${high}</span></div><div class="range-bar"><div class="range-fill" style="width:${bar}%"></div></div></div>
            <div class="card-footer"><span>السابق: <strong>${s.prev_price ?? '--'}</strong></span><span>الحجم: <strong>${formatVol(s.volume)}</strong></span><span class="chart-hint">📈 الشارت</span></div>
        </div>`;
    }).join('');
}

// --- إدارة المحفظة الاستثمارية ---
function populateCalcSelect() {
    const opts = allStocks.map(s => `<option value="${s.symbol}">${s.name} (${s.price} ${s.currency})</option>`).join('');
    document.getElementById('port-symbol').innerHTML = opts;
    document.getElementById('calc-symbol').innerHTML = opts;
}

function addPortfolioItem() {
    const sym = document.getElementById('port-symbol').value;
    const qty = parseFloat(document.getElementById('port-qty').value);
    const buyPrice = parseFloat(document.getElementById('port-buy').value);
    if (!sym || !qty || !buyPrice || qty <= 0 || buyPrice <= 0) return;

    let port = JSON.parse(localStorage.getItem(getUserKey('portfolio')) || '[]');
    port.push({ id: Date.now(), symbol: sym, qty: qty, buyPrice: buyPrice });
    localStorage.setItem(getUserKey('portfolio'), JSON.stringify(port));
    document.getElementById('port-qty').value = '';
    document.getElementById('port-buy').value = '';
    renderPortfolio();
}

function removePortfolioItem(id) {
    let port = JSON.parse(localStorage.getItem(getUserKey('portfolio')) || '[]');
    port = port.filter(x => x.id !== id);
    localStorage.setItem(getUserKey('portfolio'), JSON.stringify(port));
    renderPortfolio();
}

function renderPortfolio() {
    const port = JSON.parse(localStorage.getItem(getUserKey('portfolio')) || '[]');
    const tbody = document.getElementById('port-list');
    let totalSar = 0, costSar = 0, totalUsd = 0, costUsd = 0;

    tbody.innerHTML = port.map(item => {
        const s = allStocks.find(x => x.symbol === item.symbol) || { name: item.symbol, price: item.buyPrice, currency: '' };
        const currentVal = s.price * item.qty;
        const costVal = item.buyPrice * item.qty;
        const pl = currentVal - costVal;
        const plPct = ((pl / costVal) * 100).toFixed(2);
        const color = pl >= 0 ? '#10b981' : '#ef4444';

        if (s.currency === 'SAR') { totalSar += currentVal; costSar += costVal; }
        else { totalUsd += currentVal; costUsd += costVal; }

        return `<tr style="border-bottom:1px solid #1e293b;">
            <td style="padding:12px;"><strong>${s.name}</strong><br><small style="color:#94a3b8">${item.symbol}</small></td>
            <td>${item.qty}</td>
            <td>${item.buyPrice}</td>
            <td>${s.price}</td>
            <td style="color:${color};font-weight:bold;direction:ltr;">${pl >= 0 ? '+' : ''}${pl.toFixed(2)} (${plPct}%)</td>
            <td><button onclick="removePortfolioItem(${item.id})" style="background:none;border:none;color:#ef4444;cursor:pointer;font-size:1.1rem;">✕</button></td>
        </tr>`;
    }).join('') || '<tr><td colspan="6" style="text-align:center;padding:20px;color:#94a3b8;">محفظتك فارغة، أضف أسهمك بالأعلى لمتابعة أرباحك تلقائياً</td></tr>';

    const plSar = totalSar - costSar;
    const plUsd = totalUsd - costUsd;
    document.getElementById('port-summary').innerHTML = `
        <div class="card"><div>🇸🇦 المحفظة السعودية</div><div class="main-price" style="font-size:1.4rem;margin:8px 0;">${totalSar.toFixed(2)} SAR</div><div style="color:${plSar>=0?'#10b981':'#ef4444'}">الربح/الخسارة: ${plSar>=0?'+':''}${plSar.toFixed(2)} SAR</div></div>
        <div class="card"><div>🇺🇸 المحفظة الأمريكية</div><div class="main-price" style="font-size:1.4rem;margin:8px 0;">${totalUsd.toFixed(2)} USD</div><div style="color:${plUsd>=0?'#10b981':'#ef4444'}">الربح/الخسارة: ${plUsd>=0?'+':''}${plUsd.toFixed(2)} USD</div></div>
    `;
}

// --- حاسبة تعديل متوسط السعر ---
function calculateAverage() {
    const sym = document.getElementById('calc-symbol').value;
    const s = allStocks.find(x => x.symbol === sym);
    const oldQty = parseFloat(document.getElementById('calc-old-qty').value) || 0;
    const oldPrice = parseFloat(document.getElementById('calc-old-price').value) || 0;
    const newQty = parseFloat(document.getElementById('calc-new-qty').value) || 0;
    const newPrice = parseFloat(document.getElementById('calc-new-price').value) || (s ? s.price : 0);

    if (oldQty + newQty <= 0) return;
    const totalCost = (oldQty * oldPrice) + (newQty * newPrice);
    const totalShares = oldQty + newQty;
    const avg = totalCost / totalShares;

    document.getElementById('calc-result').innerHTML = `
        <div style="background:#0b0f19;padding:15px;border-radius:10px;border:1px solid #38bdf8;margin-top:15px;text-align:center;">
            <div style="color:#94a3b8;font-size:0.9rem;">متوسط التكلفة الجديد لسهم ${s ? s.name : ''}</div>
