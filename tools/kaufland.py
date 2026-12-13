#!/usr/bin/env python3
"""SmartBasket AI: читает акции Kaufland Moldova с официальной страницы предложений.
Данные берутся из структурированного блока страницы (window.SSR → offerData), с датами действия акций.
Печатает JSON: {"source","fetched","offers":[{id,title,subtitle,unit,price,old,discount,base,from,to,card,category}]}
Запуск: python3 -I kaufland.py > offers.json   (или: python3 -I kaufland.py saved_page.html)"""
import html, json, re, sys, datetime, urllib.request

URL = "https://www.kaufland.md/ro/oferte/prezentare-generala-oferte.html"

def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (SmartBasket price monitor)", "Accept-Language": "ro"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read().decode("utf-8", "ignore")

def num(s):
    if s is None: return None
    if isinstance(s, (int, float)): return float(s)
    m = re.search(r"\d+(?:[.,]\d+)?", str(s).replace(" ", ""))
    return float(m.group(0).replace(",", ".")) if m else None

def ssr_blocks(page):
    dec = json.JSONDecoder()
    for m in re.finditer(r"window\.SSR\[['\"][^'\"]+['\"]\]\s*=\s*", page):
        try:
            obj, _ = dec.raw_decode(page, m.end())
            yield obj
        except ValueError:
            continue

def parse(page):
    out, seen = [], set()
    for b in ssr_blocks(page):
        od = (b.get("props") or {}).get("offerData") or {}
        for cyc in od.get("cycles") or []:
            for cat in cyc.get("categories") or []:
                for o in cat.get("offers") or []:
                    card = o.get("loyaltyFormattedPrice") is not None and o.get("price") is None
                    price = num(o.get("price")) if o.get("price") is not None else num(o.get("loyaltyFormattedPrice"))
                    if not price: continue
                    oid = o.get("offerId") or (o.get("title"), o.get("subtitle"), price)
                    if oid in seen: continue
                    seen.add(oid)
                    out.append({
                        "id": o.get("klNr") or o.get("offerId"),
                        "title": html.unescape(o.get("title") or "").strip(),
                        "subtitle": html.unescape(o.get("subtitle") or "").replace("\n", " ").strip(),
                        "unit": (o.get("unit") or "").strip(),
                        "price": price,
                        "old": num(o.get("formattedOldPrice") or o.get("loyaltyFormattedOldPrice")),
                        "discount": o.get("discount") or o.get("loyaltyDiscount"),
                        "base": (o.get("formattedBasePrice") or o.get("basePrice") or o.get("loyaltyFormattedBasePrice") or "").strip(),
                        "from": o.get("dateFrom") or cat.get("salesFrom"),
                        "to": o.get("dateTo") or cat.get("salesTo"),
                        "card": bool(card),
                        "category": cat.get("displayName") or cat.get("name"),
                    })
    return out

if __name__ == "__main__":
    src = sys.argv[1] if len(sys.argv) > 1 else None
    page = open(src, encoding="utf-8", errors="ignore").read() if src else fetch(URL)
    offers = parse(page)
    json.dump({"source": URL, "fetched": datetime.date.today().isoformat(), "count": len(offers), "offers": offers}, sys.stdout, ensure_ascii=False, indent=0)
