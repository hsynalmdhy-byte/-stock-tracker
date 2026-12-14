import json
from datetime import datetime, timezone
import yfinance as yf

symbols = {
    "2222.SR": "أرامكو السعودية",
    "1120.SR": "مصرف الراجحي",
    "2010.SR": "سابك",
    "AAPL": "آبل (Apple)",
    "TSLA": "تسلا (Tesla)",
    "AMZN": "أمازون (Amazon)",
    "HON": "هانيويل (Honeywell)",
    "AMDY": "صندوق AMDY",
    "AMDU": "صندوق AMDU"
}

def get_stock_data():
    results = []
    for symbol, name in symbols.items():
        try:
            ticker = yf.Ticker(symbol)
            hist = ticker.history(period="2d")
            if not hist.empty:
                current_price = round(float(hist['Close'].iloc[-1]), 2)
                currency = "SAR" if symbol.endswith(".SR") else "USD"
                results.append({
                    "symbol": symbol,
                    "name": name,
                    "price": current_price,
                    "currency": currency
                })
        except Exception as e:
            print(f"Error fetching {symbol}: {e}")

    output = {
        "updated_at": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        "stocks": results
    }

    with open("prices.json", "w", encoding="utf-8") as f:
        json.dump(output, f, ensure_ascii=False, indent=2)

if __name__ == "__main__":
    get_stock_data()
