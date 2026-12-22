#!/usr/bin/env python3
"""Scarica i sondaggi da Wikipedia (CC BY-SA 4.0), calcola la media V9 e scrive data/sondaggi.json.
Se i dati sembrano rotti esce con errore e NON tocca il file esistente."""
import datetime as dt, json, math, pathlib, re, sys
from concurrent.futures import ThreadPoolExecutor
from wikitab import tables

OUT = pathlib.Path(__file__).resolve().parent.parent / "data" / "sondaggi.json"
PARTIES = ["FdI", "PD", "M5S", "Lega", "FI", "FN", "AVS", "A", "IV", "+E", "NM"]
MAIN = ["FdI", "PD", "M5S", "Lega", "FI", "AVS"]
ALIAS = {"EMG Different": "EMG", "Tecné": "Tecnè", "Lab2101": "Lab21", "Demos&Pi": "Demos & Pi", "Euromedia Research": "Euromedia"}
MON = {m: i + 1 for i, m in enumerate("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split())}
PAGES = ["Opinion polling for the next Italian general election", "Leadership approval opinion polling for the 2027 Italian general election", "2027 Italian centre-left primary election"]
HALF_LIFE = 12.0  # giorni

def num(x):
    m = re.match(r"[−-]?\d+(\.\d+)?", x.replace(",", "")); return float(m.group().replace("−", "-")) if m else None
def date(x, year=None):
    m = re.findall(r"(\d{1,2})(?:\s+([A-Z][a-z]{2}))?", re.sub(r"\b20\d\d\b", "", x)); y = re.search(r"\b(20\d\d)\b", x)
    y = int(y.group()) if y else year
    if not m or not m[-1][1] or m[-1][1] not in MON or not y: return None
    return dt.date(y, MON[m[-1][1]], int(m[-1][0]))
def pick(ts, *path):
    return [t for t in ts if t["path"][-len(path):] == list(path)]
def header(t, need):
    for i, r in enumerate(t["rows"][:4]):
        h = [c["x"] for c in r]
        if all(n in h for n in need): return h, t["rows"][i + 1:]
    raise ValueError(f"intestazione non trovata: {t['path']}")
def body(t, need, year=None):
    """Righe come dizionari; le celle unite fra più colonne (liste sommate) vengono ignorate."""
    h, rows = header(t, need)
    for r in rows:
        if len(r) != len(h) or r[1]["span"] > 1: continue
        d = date(r[0]["x"], year)
        if d: yield d, ALIAS.get(r[1]["x"], r[1]["x"]), r[1]["l"], num(r[2]["x"]), {k: num(c["x"]) for k, c in zip(h[3:], r[3:]) if k and c["span"] == 1 and k != "Lead" and not k.startswith("Others")}

def national(ts):
    out = []
    for y in ("2026", "2027", "2025"):
        for t in ts:
            if t["path"][-2:] == ["Party vote", y]:
                for d, f, l, n, v in body(t, MAIN, int(y)):
                    v = {p: v[p] for p in PARTIES if v.get(p) is not None}
                    if all(p in v for p in MAIN) and 70 < sum(v.values()) <= 101:
                        out.append(dict(data=d.isoformat(), istituto=f, link=l, campione=int(n) if n else None, voti=v))
    return sorted(out, key=lambda p: p["data"], reverse=True)

def average(polls, day, house, hl=HALF_LIFE, window=45):
    """Media pesata per recenza e campione; ogni istituto pesa con la radice del numero dei suoi sondaggi."""
    D = [(p, (day - dt.date.fromisoformat(p["data"])).days) for p in polls]
    D = [(p, a) for p, a in D if 0 <= a <= window]
    w0 = {id(p): .5 ** (a / hl) * math.sqrt(min(p["campione"] or 800, 2000)) for p, a in D}
    tot = {}
    for p, _ in D: tot[p["istituto"]] = tot.get(p["istituto"], 0) + w0[id(p)]
    out = {}
    for k in PARTIES:
        s = w = 0
        for p, _ in D:
            if k in p["voti"]:
                x = w0[id(p)] / math.sqrt(tot[p["istituto"]]); s += x * (p["voti"][k] - house.get(p["istituto"], {}).get(k, 0)); w += x
        if w: out[k] = s / w
    return out, len(D), len(tot)

def house_effects(polls, today):
    """Scostamento sistematico di ogni istituto dalla media, attenuato quando i sondaggi sono pochi."""
    rec = [p for p in polls if (today - dt.date.fromisoformat(p["data"])).days < 200]
    H = {}
    for _ in range(3):
        cache, dev = {}, {}
        for p in rec:
            if p["data"] not in cache: cache[p["data"]] = average(polls, dt.date.fromisoformat(p["data"]) , H)[0]
            for k, v in p["voti"].items(): dev.setdefault(p["istituto"], {}).setdefault(k, []).append(v - cache[p["data"]][k])
        H = {f: {k: sum(x) / (len(x) + 5) for k, x in d.items()} for f, d in dev.items()}
        for k in PARTIES:
            m = [h[k] for h in H.values() if k in h]; m = sum(m) / len(m) if m else 0
            for h in H.values():
                if k in h: h[k] -= m
    return H

def simple(t, need, keep, year=None, n=6):
    return [dict(data=d.isoformat(), istituto=f, campione=int(s) if s else None, valori={k: x for k, x in v.items() if x is not None and (not keep or k in keep)}) for d, f, _, s, v in body(t, need, year)][:n]

def main():
    today = dt.datetime.now(dt.timezone.utc).date()
    (g, G), (l, L), (p, P) = ThreadPoolExecutor(3).map(tables, PAGES)
    polls = national(G); H = house_effects(polls, today)
    avg, n, inst = average(polls, today, H)
    prev, _, _ = average(polls, today - dt.timedelta(30), H)
    tot = sum(avg.values())
    assert n >= 5 and inst >= 3 and 85 < tot < 101 and avg["FdI"] > 5, f"dati sospetti: n={n} ist={inst} somma={tot}"
    trend = []
    for i in range(52, -1, -1):
        d = today - dt.timedelta(7 * i); a, k, _ = average(polls, d, H)
        if k >= 3: trend.append(dict(data=d.isoformat(), voti={q: round(v, 2) for q, v in a.items()}))
    ages = []
    for name, lab in [("18–24-year-olds", "18-24"), ("25–34-year-olds", "25-34"), ("35–44-year-olds", "35-44"), ("45–54-year-olds", "45-54"), ("55–64-year-olds", "55-64"), ("Over 65-year-olds", "65+")]:
        for t in pick(G, name):
            r = [x for x in simple(t, ["FdI", "PD"], PARTIES) if x["istituto"] != "Election result"]
            if r: ages.append(dict(eta=lab, **r[0])); break
    gov = [x for t in L if t["path"][-2:-1] == ["Government approval rating"] and t["path"][-1] in ("2026", "2027") for x in simple(t, ["Approve", "Disapprove"], ["Approve", "Disapprove"], int(t["path"][-1]), 40)]
    gov = sorted(gov, key=lambda x: x["data"], reverse=True)
    lead = sorted([x for t in L if t["path"][-2:-1] == ["Party leaders approval rating"] and t["path"][-1] in ("2026", "2027") for x in simple(t, ["Meloni", "Schlein"], None, int(t["path"][-1]), 9)], key=lambda x: x["data"], reverse=True)[:6]
    duel = [dict(sfidante=t["path"][-1].split(" vs. ")[1], **r[0]) for t in L if t["path"][-1].startswith("Meloni vs. ") for r in [simple(t, ["Meloni"], None, None, 1)] if r]
    prim = [x for t in P if t["path"][-1:] == ["Leadership election"] for x in (simple(t, ["Schlein", "Conte"], None) if any("Schlein" == c["x"] for r in t["rows"][:4] for c in r) and t["rows"][2][3]["x"] == "Schlein" else [])][:6]
    def by(name, col, need):
        out = []
        for t in pick(G, name):
            try: h, rows = header(t, [col] + need)
            except ValueError: continue
            for r in rows:
                d = date(r[0]["x"])
                if d and len(r) == len(h): out.append(dict(nome=r[3]["x"], data=d.isoformat(), istituto=r[1]["x"], valori={k: num(c["x"]) for k, c in reversed(list(zip(h[4:], r[4:]))) if k != "Lead" and num(c["x"]) is not None}))
            break
        return out
    agg = [dict(nome=r[0]["x"], data=(date(r[2]["x"]) or today).isoformat(), voti={k: num(c["x"]) for k, c in zip(h, r) if k in PARTIES and c["span"] == 1 and num(c["x"]) is not None})
           for t in pick(G, "Party vote aggregations") for h, rows in [header(t, MAIN)] for r in rows if len(r) == len(h) and r[0]["span"] == 1 and num(r[3]["x"]) and "2022" not in r[0]["x"] and (today - (date(r[2]["x"]) or today)).days < 21]
    out = dict(
        aggiornato=dt.datetime.now(dt.timezone.utc).isoformat(timespec="minutes"),
        fonte=dict(nome="Wikipedia (en)", licenza="CC BY-SA 4.0", pagine=[dict(titolo=x["title"], revisione=x["revid"], url="https://en.wikipedia.org/w/index.php?oldid=%d" % x["revid"]) for x in (g, l, p)]),
        media=dict(voti={k: round(v, 2) for k, v in avg.items()}, un_mese_fa={k: round(v, 2) for k, v in prev.items()}, altri=round(100 - tot, 2), sondaggi=n, istituti=inst),
        andamento=trend, ultimi=polls[:40], effetti_istituto={f: {k: round(v, 2) for k, v in h.items()} for f, h in H.items()},
        aggregatori=agg, governo=gov[:40], leader=lead, duelli=duel, primarie=prim, eta=ages,
        regioni=by("By regions", "Region", ["CSX", "CDX"]), tifo=by("By football team supported", "Tifosi", ["FdI", "PD"]))
    OUT.parent.mkdir(exist_ok=True); OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print("media", out["media"])
    for k in ("ultimi", "aggregatori", "andamento", "governo", "leader", "duelli", "primarie", "eta", "regioni", "tifo"): print(k, len(out[k]), json.dumps(out[k][0], ensure_ascii=False)[:230] if out[k] else "VUOTO")
    if agg: print("scarto medio dagli altri aggregatori:", {k: round(avg[k] - sum(a["voti"][k] for a in agg if k in a["voti"]) / max(1, sum(k in a["voti"] for a in agg)), 2) for k in PARTIES})

if __name__ == "__main__": main()
