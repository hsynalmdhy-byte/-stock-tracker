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

    grid.innerHTML = list.map(s => {
        const ch = s.change ?? 0;
        const pct = s.change_percent ?? 0;
        const cls = ch > 0 ? 'up' : (ch < 0 ? 'down' : 'neutral');
        const sign = ch > 0 ? '+' : '';
        const arr = ch > 0 ? '▲' : (ch < 0 ? '▼' : '▬');
        const low = s.low ?? s.price;
        const high = s.high ?? s.price;
        const bar = high > low ? Math.min(100, Math.max(0, ((s.price - low) / (high - low)) * 100)) : 50;
        const tv = s.tv_symbol || s.symbol;

        return `<div class="card" onclick="openChart('${tv}','${s.name}')">
            <div class="card-header"><div><div class="stock-name">${s.name}</div><div class="stock-symbol">${s.symbol}</div></div><div class="badge ${cls}">${arr} ${sign}${ch} (${sign}${pct}%)</div></div>
            <div class="price-row"><span class="main-price">${s.price}</span><span class="currency">${s.currency}</span></div>
            <div class="range-box"><div class="range-labels"><span>أدنى: ${low}</span><span>أعلى: ${high}</span></div><div class="range-bar"><div class="range-fill" style="width:${bar}%"></div></div></div>
            <div class="card-footer"><span>السابق: <strong>${s.prev_price ?? '--'}</strong></span><span>الحجم: <strong>${formatVol(s.volume)}</strong></span><span class="chart-hint">📈 الشارت</span></div>
        </div>`;
    }).join('');
}

function openChart(sym, name) {
    document.getElementById('modal-title').textContent = name + ' (' + sym + ')';
    document.getElementById('chart-modal').classList.add('open');
    const container = document.getElementById('tv-chart-container');
    const host = ['s3', 'tradingview', 'com'].join('.');
    const path = ['widgetembed', ''].join('/');
    const query = '?symbol=' + encodeURIComponent(sym) + '&interval=D&theme=dark&style=1&locale=ar_AE&timezone=Asia%2FRiyadh';
    container.innerHTML = '<iframe src="https://' + host + '/' + path + query + '" style="width:100%;height:100%;border:0;" allowfullscreen></iframe>';
}

function closeChart() {
    document.getElementById('chart-modal').classList.remove('open');
    document.getElementById('tv-chart-container').innerHTML = '';
}

initApp();
