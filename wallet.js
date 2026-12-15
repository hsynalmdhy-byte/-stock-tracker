let accMode = 'demo';
const wKey = () => `${(JSON.parse(localStorage.getItem('current_user')||'{"email":"g"}')).email}_${accMode}_w`;

function loadWallet() {
    let w = JSON.parse(localStorage.getItem(wKey()) || 'null');
    if (!w) {
        w = accMode === 'demo' ? { sar: 100000, usd: 25000, hold: {} } : { sar: 0, usd: 0, hold: {} };
        localStorage.setItem(wKey(), JSON.stringify(w));
    }
    return w;
}

window.setAccMode = function(m) {
    accMode = m;
    document.getElementById('m-demo').style.background = m==='demo' ? '#10b981' : 'transparent';
    document.getElementById('m-demo').style.color = m==='demo' ? '#060913' : '#94a3b8';
    document.getElementById('m-live').style.background = m==='live' ? '#38bdf8' : 'transparent';
    document.getElementById('m-live').style.color = m==='live' ? '#060913' : '#94a3b8';
    window.renderWalletUI();
};

window.initWalletSystem = function() {
    const h = document.querySelector('.top-header');
    if (h && !document.getElementById('mode-box')) {
        const d = document.createElement('div');
        d.id = 'mode-box';
        d.style.cssText = 'display:flex;background:#060913;border:1px solid #38bdf8;border-radius:10px;padding:3px;gap:4px;';
        d.innerHTML = `<button type="button" id="m-demo" onclick="setAccMode('demo')" style="background:#10b981;color:#060913;border:none;padding:6px 14px;border-radius:8px;font-weight:bold;cursor:pointer;">🟢 حساب تجريبي</button><button type="button" id="m-live" onclick="setAccMode('live')" style="background:transparent;color:#94a3b8;border:none;padding:6px 14px;border-radius:8px;font-weight:bold;cursor:pointer;">🔵 حساب أساسي</button>`;
        h.insertBefore(d, h.children[1]);
    }
    window.renderWalletUI();
};

window.manageFunds = function(isWithdraw) {
    const amt = parseFloat(document.getElementById('dep-amt').value);
    const cur = document.getElementById('dep-cur').value;
    if (!amt || amt <= 0) return alert('الرجاء إدخال مبلغ صحيح');
    const w = loadWallet();

    if (!isWithdraw) {
        if (cur === 'SAR') w.sar = +(w.sar + amt).toFixed(2);
        else w.usd = +(w.usd + amt).toFixed(2);
        alert(`✅ تم إيداع ${amt.toLocaleString()} ${cur} بنجاح في حسابك الأساسي!`);
    } else {
        const bal = cur === 'SAR' ? w.sar : w.usd;
        if (amt > bal) return alert(`❌ رصيدك النقدي غير كافٍ للسحب! المتوفر حالياً: ${bal.toLocaleString()} ${cur}`);
        if (cur === 'SAR') w.sar = +(w.sar - amt).toFixed(2);
        else w.usd = +(w.usd - amt).toFixed(2);
        alert(`💸 تم تقديم طلب سحب ${amt.toLocaleString()} ${cur} بنجاح وخصمها من المحفظة!`);
    }

    localStorage.setItem(wKey(), JSON.stringify(w));
    document.getElementById('dep-amt').value = '';
    window.renderWalletUI();
};

window.execOrder = function(isSell) {
    const sym = document.getElementById('port-symbol').value;
    const qty = parseInt(document.getElementById('port-qty').value);
    const s = allStocks.find(x => x.symbol === sym);
    if (!s || !qty || qty <= 0) return alert('أدخل كمية صحيحة');
    const w = loadWallet(), tot = +(s.price * qty).toFixed(2), isSar = s.currency === 'SAR';
    if (!isSell) {
        if (tot > (isSar ? w.sar : w.usd)) return alert('الرصيد غير كافٍ!');
        if (isSar) w.sar = +(w.sar - tot).toFixed(2); else w.usd = +(w.usd - tot).toFixed(2);
        const cur = w.hold[sym] || { qty: 0, avg: 0 };
        w.hold[sym] = { qty: cur.qty + qty, avg: +(((cur.qty * cur.avg) + tot) / (cur.qty + qty)).toFixed(2) };
    } else {
        const cur = w.hold[sym];
        if (!cur || cur.qty < qty) return alert('الكمية غير كافية للبيع!');
        if (isSar) w.sar = +(w.sar + tot).toFixed(2); else w.usd = +(w.usd + tot).toFixed(2);
        cur.qty -= qty;
        if (cur.qty === 0) delete w.hold[sym];
    }
    localStorage.setItem(wKey(), JSON.stringify(w));
    document.getElementById('port-qty').value = '';
    window.renderWalletUI();
};

window.renderWalletUI = function() {
    const w = loadWallet(), pv = document.getElementById('portfolio-view');
    let box = document.getElementById('w-banner');
    if (!box) { box = document.createElement('div'); box.id = 'w-banner'; pv.insertBefore(box, pv.firstChild); }
    box.innerHTML = accMode === 'live'
        ? `<div style="background:rgba(56,189,248,0.12);padding:16px;border-radius:12px;border:1px solid #38bdf8;margin-bottom:16px;">
            <h3 style="margin:0 0 10px;color:#38bdf8;">💳 إدارة أموال الحساب الأساسي (إيداع وسحب)</h3>
            <div class="form-row">
                <input type="number" id="dep-amt" class="login-input" placeholder="المبلغ" min="1">
                <select id="dep-cur"><option value="SAR">ريال سعودي (SAR)</option><option value="USD">دولار أمريكي (USD)</option></select>
                <button type="button" class="login-btn" style="background:#10b981;" onclick="manageFunds(false)">➕ إيداع أموال</button>
                <button type="button" class="login-btn" style="background:#f59e0b;color:#060913;" onclick="manageFunds(true)">💸 سحب أموال</button>
            </div>
           </div>`
        : `<div style="background:rgba(16,185,129,0.12);padding:12px 16px;border-radius:12px;border:1px solid #10b981;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;"><span style="color:#10b981;font-weight:bold;">🟢 وضع التدريب (أموال وهمية)</span><button type="button" onclick="localStorage.removeItem(wKey());renderWalletUI();" style="background:#10b981;color:#000;border:none;padding:5px 10px;border-radius:6px;font-weight:bold;cursor:pointer;">تجديد الرصيد</button></div>`;
    if (document.getElementById('port-buy')) document.getElementById('port-buy').style.display = 'none';
    const b = document.querySelector('#portfolio-view .form-row .login-btn:last-of-type');
    if (b && b.id !== 'b-exec' && !b.onclick.toString().includes('manageFunds')) {
        b.id = 'b-exec'; b.textContent = '🟢 شراء'; b.style.background = '#10b981'; b.onclick = () => window.execOrder(false);
        const sb = document.createElement('button'); sb.type = 'button'; sb.className = 'login-btn'; sb.style.background = '#ef4444'; sb.textContent = '🔴 بيع'; sb.onclick = () => window.execOrder(true);
        b.parentNode.appendChild(sb);
    }
    document.getElementById('port-summary').innerHTML = `<div class="card"><div>🇸🇦 الكاش السعودي</div><div class="main-price" style="font-size:1.3rem;color:#38bdf8;">${w.sar.toLocaleString()} SAR</div></div><div class="card"><div>🇺🇸 الكاش الأمريكي</div><div class="main-price" style="font-size:1.3rem;color:#4ade80;">${w.usd.toLocaleString()} USD</div></div>`;
    document.getElementById('port-list').innerHTML = Object.entries(w.hold).map(([sym, h]) => {
        const s = allStocks.find(x => x.symbol === sym) || { name: sym, price: h.avg };
        const pl = (s.price - h.avg) * h.qty;
        return `<tr style="border-bottom:1px solid rgba(255,255,255,0.06);"><td><strong>${s.name}</strong></td><td>${h.qty}</td><td>${h.avg}</td><td>${s.price}</td><td style="color:${pl>=0?'#10b981':'#ef4444'};direction:ltr;">${pl>=0?'+':''}${pl.toFixed(2)}</td><td>-</td></tr>`;
    }).join('') || '<tr><td colspan="6" style="text-align:center;padding:15px;color:#94a3b8;">المحفظة فارغة</td></tr>';
};
