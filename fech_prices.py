import json
from datetime import datetime, timezone, timedelta
import yfinance as yf

# المؤشرات الرئيسية
indices = {
    "^TASI.SR": "المؤشر العام (تاسي)",
    "^GSPC": "مؤشر S&P 500"
}

# الأسهم والصناديق
symbols = {
    "2222.SR": {"name": "أرامكو السعودية", "market": "saudi"},
    "1120.SR": {"name": "مصرف الراجحي", "market": "saudi"},
    "2010.SR": {"name": "سابك", "market": "saudi"},
    "AAPL": {"name": "آبل (Apple)", "market": "us"},
    "TSLA": {"name": "تسلا (Tesla)", "market": "us"},
    "AMZN": {"name": "أمازون (Amazon)", "market": "us"},
    "HON": {"name": "هانيويل (Honeywell)", "market": "us"},
    "AMDY": {"name": "صندوق AMDY", "market": "etf"},
    "AMDU": {"name": "صندوق AMDU", "market": "etf"}
}

def fetch_ticker_stats(symbol):
    ticker = yf.Ticker(symbol)
    hist = ticker.history(period="5d")
    if hist.empty:
        return None
    
    current = round(float(hist['Close'].iloc[-1]), 2)
    prev = round(float(hist['Close'].iloc[-2]), 2) if len(hist) >= 2 else current
    high = round(float(hist['High'].iloc[-1]), 2)
    low = round(float(hist['Low'].iloc[-1]), 2)
    volume = int(hist['Volume'].iloc[-1])
    
    change = round(current - prev, 2)
    change_pct = round((change / prev) * 100, 2) if prev != 0 else 0.0
    
    return {
        "price": current,
        "prev_price": prev,
        "high": high,
        "low": low,
        "volume": volume,
        "change": change,
        "change_percent": change_pct
    }

def get_all_data():
    indices_data = []
    for sym, name in indices.items():
        try:
            stats = fetch_ticker_stats(sym)
            if stats:
                indices_data.append({"symbol": sym, "name": name, **stats})
        except Exception as e:
            print(f"Index error {sym}: {e}")

    stocks_data = []
    for sym, info in symbols.items():
        try:
            stats = fetch_ticker_stats(sym)
            if stats:
                currency = "SAR" if sym.endswith(".SR") else "USD"
                # تجهيز الرمز المتوافق مع شارت TradingView
                tv_symbol = f"TADAWUL:{sym.replace('.SR', '')}" if sym.endswith(".SR") else sym
                stocks_data.append({
                    "symbol": sym,
                    "tv_symbol": tv_symbol,
                    "name": info["name"],
                    "market": info["market"],
                    "currency": currency,
                    **stats
                })
        except Exception as e:
            print(f"Stock error {sym}: {e}")

    riyadh_tz = timezone(timedelta(hours=3))
    output = {
        "updated_at": datetime.now(riyadh_tz).strftime("%Y-%m-%d %I:%M %p بتوقيت السعودية"),
        "indices": indices_data,
        "stocks": stocks_data
    }

    with open("prices.json", "w", encoding="utf-8") as f:
        json.dump(output, f, ensure_ascii=False, indent=2)

if __name__ == "__main__":
    get_all_data()
