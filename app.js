let allStocks = [];
let currentMarket = 'all';

function formatVol(v) {
    if (!v) return '--';
    if (v >= 1e6) return (v / 1e6).toFixed(2) + 'M';
    if (v >= 1e3) return (v / 1e3).toFixed(1) + 'K';
    return v;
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
        renderStocks();
    } catch (e) {
        document.getElementById('last-updated').textContent = 'في انتظار تشغيل التحديث من Actions';
    }
}

function filterMarket(m, btn) {
    currentMarket = m;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderStocks();
}

function renderStocks() {
    const grid = document.getElementById('stocks-grid');
    const q = document.getElementById('search-input').value.toLowerCase();
    const list = allStocks.filter(s => (currentMarket === 'all' || s.market === currentMarket) && (s.name.toLowerCase().includes(q) || s.symbol.toLowerCase().includes(q)));

    grid.innerHTML = list.map((s) => {
        const ch = s.change ?? 0;
        const pct = s.change_percent ?? 0;
        const cls = ch > 0 ? 'up' : (ch < 0 ? 'down' : 'neutral');
        const sign = ch > 0 ? '+' : '';
        const arr = ch > 0 ? '▲' : (ch < 0 ? '▼' : '▬');
        const low = s.low ?? s.price;
        const high = s.high ?? s.price;
        const bar = high > low ? Math.min(100, Math.max(0, ((s.price - low) / (high - low)) * 100)) : 50;

        return `<div class="card" onclick="openChart('${s.symbol}')">
            <div class="card-header"><div><div class="stock-name">${s.name}</div><div class="stock-symbol">${s.symbol}</div></div><div class="badge ${cls}">${arr} ${sign}${ch} (${sign}${pct}%)</div></div>
            <div class="price-row"><span class="main-price">${s.price}</span><span class="currency">${s.currency}</span></div>
            <div class="range-box"><div class="range-labels"><span>أدنى: ${low}</span><span>أعلى: ${high}</span></div><div class="range-bar"><div class="range-fill" style="width:${bar}%"></div></div></div>
            <div class="card-footer"><span>السابق: <strong>${s.prev_price ?? '--'}</strong></span><span>الحجم: <strong>${formatVol(s.volume)}</strong></span><span class="chart-hint">📈 الشارت</span></div>
        </div>`;
    }).join('');
}

function openChart(sym) {
    const s = allStocks.find(item => item.symbol === sym);
    if (!s) return;

    document.getElementById('modal-title').textContent = `${s.name} (${s.symbol}) - أداء آخر شهر`;
    document.getElementById('chart-modal').classList.add('open');
    const container = document.getElementById('tv-chart-container');

    const prices = s.closes || [s.prev_price, s.price];
    const dates = s.dates || ['أمس', 'اليوم'];
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const span = (max - min) || 1;
    const isUp = prices[prices.length - 1] >= prices[0];
    const lineColor = isUp ? '#10b981' : '#ef4444';

    const w = 800, h = 340, pad = 45;
    const points = prices.map((p, i) => {
        const x = pad + (i / Math.max(1, prices.length - 1)) * (w - pad * 2);
        const y = h - pad - ((p - min) / span) * (h - pad * 2);
        return `${x},${y}`;
    }).join(' ');

    const areaPoints = `${pad},${h - pad} ${points} ${w - pad},${h - pad}`;

    container.innerHTML = `
        <div style="padding:20px; display:flex; flex-direction:column; height:100%; justify-content:space-between;">
            <div style="display:flex; justify-content:space-around; background:#0b0f19; padding:12px; border-radius:10px; border:1px solid #1e293b;">
                <div><span style="color:#94a3b8;font-size:0.85rem;">السعر الحالي:</span> <strong style="color:#38bdf8;">${s.price} ${s.currency}</strong></div>
                <div><span style="color:#94a3b8;font-size:0.85rem;">أعلى خلال شهر:</span> <strong style="color:#10b981;">${max}</strong></div>
                <div><span style="color:#94a3b8;font-size:0.85rem;">أدنى خلال شهر:</span> <strong style="color:#ef4444;">${min}</strong></div>
            </div>
            <svg viewBox="0 0 ${w} ${h}" style="width:100%; height:75%; overflow:visible;">
                <defs>
                    <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="${lineColor}" stop-opacity="0.35"/>
                        <stop offset="100%" stop-color="${lineColor}" stop-opacity="0.0"/>
                    </linearGradient>
                </defs>
                <line x1="${pad}" y1="${pad}" x2="${w - pad}" y2="${pad}" stroke="#1e293b" stroke-dasharray="4"/>
                <line x1="${pad}" y1="${h - pad}" x2="${w - pad}" y2="${h - pad}" stroke="#1e293b"/>
                <polygon points="${areaPoints}" fill="url(#chartGrad)"/>
                <polyline fill="none" stroke="${lineColor}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" points="${points}"/>
                <text x="${pad - 8}" y="${pad + 5}" fill="#94a3b8" font-size="13" text-anchor="end">${max}</text>
                <text x="${pad - 8}" y="${h - pad}" fill="#94a3b8" font-size="13" text-anchor="end">${min}</text>
                <text x="${pad}" y="${h - 15}" fill="#94a3b8" font-size="12" text-anchor="start">${dates[0]}</text>
                <text x="${w - pad}" y="${h - 15}" fill="#94a3b8" font-size="12" text-anchor="end">${dates[dates.length - 1]}</text>
            </svg>
        </div>
    `;
}

function closeChart() {
    document.getElementById('chart-modal').classList.remove('open');
}

initApp();
