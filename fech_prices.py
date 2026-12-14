import json
import urllib.request
from datetime import datetime

SYMBOLS = {
    "2222.SR": "أرامكو السعودية",
    "1120.SR": "مصرف الراجحي",
    "2010.SR": "سابك",
    "AAPL": "آبل (Apple)",
    "TSLA": "تسلا (Tesla)"
}

def get_stock_data():
    results = []
    headers = {'User-Agent': 'Mozilla/5.0'}
    
    for symbol, name in SYMBOLS.items():
        try:
            url = f"https://yahoo.com{symbol}?interval=1d&range=1d"
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=10) as response:
                data = json.loads(response.read().decode())
                meta = data['chart']['result'][0]['meta']
                price = round(meta['regularMarketPrice'], 2)
                prev_close = meta['chartPreviousClose']
                change = round(((price - prev_close) / prev_close) * 100, 2)
                currency = meta.get('currency', 'SAR')
                
                results.append({
                    "symbol": symbol,
                    "name": name,
                    "price": price,
                    "change": change,
                    "currency": currency
                })
        except Exception as e:
            print(f"Error fetching {symbol}: {e}")

    output = {
        "updated_at": datetime.utcnow().strftime("%Y-%m-%d %H:%M UTC"),
        "stocks": results
    }
    
    with open("prices.json", "w", encoding="utf-8") as f:
        json.dump(output, f, ensure_ascii=False, indent=2)

if __name__ == "__main__":
    get_stock_data()
