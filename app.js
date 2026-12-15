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
    const favs = JSON.parse(localStorage.getItem(uKey('favs')) || '[]');
    const list = allStocks.filter(s => (currentMarket!=='fav'||favs.includes(s.symbol)) && (currentMarket==='all'||currentMarket==='fav'||s.market===currentMarket) && (s.name.toLowerCase().includes(q)||s.symbol.toLowerCase().includes(q)));
    grid.innerHTML = list.map(s => {
        const ch = s.change??0, pct = s.change_percent??0, cls = ch>0?'up':ch<0?'down':'neutral', sign = ch>0?'+':'', arr = ch>0?'▲':ch<0?'▼':'▬';
        const low = s.low??s.price, high = s.high??s.price, bar = high>low ? Math.min(100,Math.max(0,((s.price-low)/(high-low))*100)) : 50;
        return `<div class="card" onclick="openChart('${s.symbol}')"><div class="card-header"><div><div class="stock-name"><span onclick="toggleFav(event,'${s.symbol}')" style="margin-left:6px;">${favs.includes(s.symbol)?'⭐':'☆'}</span>${s.name}</div><div class="stock-symbol">${s.symbol}</div></div><div class="badge ${cls}">${arr} ${sign}${ch} (${sign}${pct}%)</div></div><div class="price-row"><span class="main-price">${s.price}</span><span class="currency">${s.currency}</span></div><div class="range-box"><div class="range-labels"><span>أدنى: ${low}</span><span>أعلى: ${high}</span></div><div class="range-bar"><div class="range-fill" style="width:${bar}%"></div></div></div><div class="card-footer"><span>السابق: <strong>${s.prev_price??'--'}</strong></span><button type="button" onclick="quickBuy(event,'${s.symbol}')" style="background:#10b981;color:#fff;border:none;padding:4px 10px;border-radius:6px;cursor:pointer;font-weight:bold;">⚡ شراء/بيع</button><span class="chart-hint">📈 الشارت</span></div></div>`;
    }).join('');
}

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
        if (total > bal) return alert(`رصيدك غير كافٍ! المتوفر: ${bal} ${s.currency}`);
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
    if (document.getElementById('port-buy')) document.getElementById('port-buy').style.display = 'none';
    const addBtn = document.querySelector('#portfolio-view .login-btn');
    if (addBtn) {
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
    }).join('') || '<tr><td colspan="6" style="text-align:center;padding:20px;color:#94a3b8;">محفظتك فارغة، اشترِ أول سهم بالأعلى!</td></tr>';

    document.getElementById('port-summary').innerHTML = `
        <div class="card"><div>🇸🇦 الكاش السعودي المتاح</div><div class="main-price" style="font-size:1.3rem;color:#38bdf8;">${w.sar.toLocaleString()} SAR</div><div style="font-size:0.85rem;color:#94a3b8;">قيمة الأسهم: ${stkSar.toFixed(2)} SAR</div></div>
        <div class="card"><div>🇺🇸 الكاش الأمريكي المتاح</div><div class="main-price" style="font-size:1.3rem;color:#4ade80;">${w.usd.toLocaleString()} USD</div><div style="font-size:0.85rem;color:#94a3b8;">قيمة الأسهم: ${stkUsd.toFixed(2)} USD</div></div>
    `;
}

function calculateAverage() {
    const s = allStocks.find(x=>x.symbol===document.getElementById('calc-symbol').value);
    const oq = +document.getElementById('calc-old-qty').value||0, op = +document.getElementById('calc-old-price').value||0, nq = +document.getElementById('calc-new-qty').value||0, np = +document.getElementById('calc-new-price').value||(s?s.price:0);
    if (oq+nq <= 0) return;
    const avg = ((oq*op)+(nq*np))/(oq+nq);
    document.getElementById('calc-result').innerHTML = `<div style="background:rgba(15,23,42,0.8);padding:15px;border-radius:10px;border:1px solid #38bdf8;margin-top:15px;text-align:center;"><div>المتوسط الجديد: <strong style="color:#38bdf8;font-size:1.5rem;">${avg.toFixed(2)} ${s?s.currency:''}</strong></div></div>`;
}

function openChart(sym) {
    const s = allStocks.find(x=>x.symbol===sym); if (!s) return;
    document.getElementById('modal-title').textContent = `${s.name} (${s.symbol})`;
    document.getElementById('chart-modal').classList.add('open');
    const p = s.closes || [s.prev_price, s.price], min = Math.min(...p), max = Math.max(...p), span = (max-min)||1, col = p[p.length-1]>=p[0]?'#10b981':'#ef4444';
    const pts = p.map((v,i)=>`${40+(i/Math.max(1,p.length-1))*720},${300-((v-min)/span)*260}`).join(' ');
    document.getElementById('tv-chart-container').innerHTML = `<svg viewBox="0 0 800 340" style="width:100%;height:100%;padding:20px;"><polyline fill="none" stroke="${col}" stroke-width="4" points="${pts}"/><text x="35" y="45" fill="#94a3b8" text-anchor="end">${max}</text><text x="35" y="300" fill="#94a3b8" text-anchor="end">${min}</text></svg>`;
}

function closeChart() { document.getElementById('chart-modal').classList.remove('open'); }
initApp();
