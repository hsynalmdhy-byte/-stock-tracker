import json
from datetime import datetime, timezone, timedelta
import yfinance as yf

indices = {
    "^TASI.SR": "تاسي (TASI)",
    "^GSPC": "S&P 500",
    "^IXIC": "ناسداك (NASDAQ)",
    "GC=F": "الذهب (Gold)"
}

symbols = {
    "2222.SR": {"name": "أرامكو السعودية", "market": "saudi"},
    "1120.SR": {"name": "مصرف الراجحي", "market": "saudi"},
    "1180.SR": {"name": "البنك الأهلي السعودي", "market": "saudi"},
    "2010.SR": {"name": "سابك", "market": "saudi"},
    "7010.SR": {"name": "اس تي سي (STC)", "market": "saudi"},
    "2082.SR": {"name": "أكوا باور", "market": "saudi"},
    "1211.SR": {"name": "معادن", "market": "saudi"},
    "7203.SR": {"name": "علم (Elm)", "market": "saudi"},
    "2280.SR": {"name": "المراعي", "market": "saudi"},
    "1150.SR": {"name": "مصرف الإنماء", "market": "saudi"},
    "4263.SR": {"name": "سال للخدمات اللوجستية", "market": "saudi"},
    "2382.SR": {"name": "أديس القابضة", "market": "saudi"},
    "AAPL": {"name": "آبل (Apple)", "market": "us"},
    "NVDA": {"name": "إنفيديا (NVIDIA)", "market": "us"},
    "MSFT": {"name": "مايكروسوفت (Microsoft)", "market": "us"},
    "AMZN": {"name": "أمازون (Amazon)", "market": "us"},
    "TSLA": {"name": "تسلا (Tesla)", "market": "us"},
    "META": {"name": "ميتا (Meta)", "market": "us"},
    "GOOGL": {"name": "ألفابت (Google)", "market": "us"},
    "AMD": {"name": "إيه إم دي (AMD)", "market": "us"},
    "HON": {"name": "هانيويل (Honeywell)", "market": "us"},
    "NFLX": {"name": "نتفليكس (Netflix)", "market": "us"},
    "AMDY": {"name": "صندوق AMDY", "market": "etf"},
    "AMDU": {"name": "صندوق AMDU", "market": "etf"},
    "SPY": {"name": "صندوق S&P 500 (SPY)", "market": "etf"},
    "QQQ": {"name": "صندوق ناسداك (QQQ)", "market": "etf"},
    "VOO": {"name": "صندوق فانغارد (VOO)", "market": "etf"},
    "TSLY": {"name": "صندوق TSLY", "market": "etf"},
    "NVDY": {"name": "صندوق NVDY", "market": "etf"},
    "GLD": {"name": "صندوق الذهب (GLD)", "market": "etf"}
}

def fetch_stats(symbol):
    hist = yf.Ticker(symbol).history(period="1mo")
    if hist.empty:
        return None
    cur = round(float(hist['Close'].iloc[-1]), 2)
    prev = round(float(hist['Close'].iloc[-2]), 2) if len(hist) >= 2 else cur
    high = round(float(hist['High'].iloc[-1]), 2)
    low = round(float(hist['Low'].iloc[-1]), 2)
    vol = int(hist['Volume'].iloc[-1])
    ch = round(cur - prev, 2)
    pct = round((ch / prev) * 100, 2) if prev != 0 else 0.0
    closes = [round(float(c), 2) for c in hist['Close']]
    return {"price": cur, "prev_price": prev, "high": high, "low": low, "volume": vol, "change": ch, "change_percent": pct, "closes": closes}

def main():
    idx_list = []
    for sym, name in indices.items():
        try:
            st = fetch_stats(sym)
            if st:
                idx_list.append({"symbol": sym, "name": name, **st})
        except Exception:
            pass

    stk_list = []
    for sym, info in symbols.items():
        try:
            st = fetch_stats(sym)
            if st:
                stk_list.append({"symbol": sym, "name": info["name"], "market": info["market"], "currency": "SAR" if sym.endswith(".SR") else "USD", **st})
        except Exception:
            pass

    tz = timezone(timedelta(hours=3))
    out = {"updated_at": datetime.now(tz).strftime("%Y-%m-%d %I:%M %p بتوقيت السعودية"), "indices": idx_list, "stocks": stk_list}
    with open("prices.json", "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)

if __name__ == "__main__":
    main()
