"""Lettore minimo di tabelle Wikipedia (solo libreria standard)."""
import json, re, time, urllib.parse, urllib.request
from html.parser import HTMLParser

API = "https://en.wikipedia.org/w/api.php"

def fetch(page, tries=3):
    q = urllib.parse.urlencode(dict(action="parse", page=page, prop="text|revid", format="json", formatversion=2, redirects=1, disabletoc=1))
    for i in range(tries):
        try:
            r = urllib.request.Request(f"{API}?{q}", headers={"User-Agent": "politometro-polls/9.0 (static site updater)"})
            with urllib.request.urlopen(r, timeout=60) as f:
                p = json.load(f)
            if "parse" not in p: raise RuntimeError(p.get("error"))
            return p["parse"]
        except Exception:
            if i == tries - 1: raise
            time.sleep(3 * (i + 1))

class Tables(HTMLParser):
    """Lista di {path: [titoli], rows: [[(testo, link)]]} con rowspan/colspan espansi."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.out, self.path, self.stack, self.h, self.skip = [], {}, [], None, 0
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if self.skip:
            if tag not in ("br", "img", "input", "link", "meta", "hr", "wbr"): self.skip += 1
            return
        if tag in ("style", "script", "sup") or "display:none" in (a.get("style") or "").replace(" ", ""):
            self.skip = 1; return
        if re.fullmatch("h[2-5]", tag): self.h = [int(tag[1]), ""]
        elif tag == "table": self.stack.append(dict(path=[self.path[k] for k in sorted(self.path)], raw=[], cell=None))
        elif self.stack:
            t = self.stack[-1]
            if tag == "tr": t["raw"].append([])
            elif tag in ("td", "th"):
                if not t["raw"]: t["raw"].append([])
                n = lambda k: max(1, int(re.sub(r"\D", "", a.get(k) or "1") or 1))
                t["cell"] = dict(x="", l=None, r=n("rowspan"), c=n("colspan")); t["raw"][-1].append(t["cell"])
            elif tag == "a" and t["cell"] is not None and (a.get("href") or "").startswith("http"): t["cell"]["l"] = t["cell"]["l"] or a["href"]
            elif tag == "br" and t["cell"] is not None: t["cell"]["x"] += " "
    def handle_endtag(self, tag):
        if self.skip: self.skip -= 1; return
        if re.fullmatch("h[2-5]", tag) and self.h:
            l, s = self.h; self.path = {k: v for k, v in self.path.items() if k < l}; self.path[l] = s.strip(); self.h = None
        elif tag in ("td", "th") and self.stack: self.stack[-1]["cell"] = None
        elif tag == "table" and self.stack:
            t = self.stack.pop(); self.out.append(dict(path=t["path"], rows=grid(t["raw"])))
    def handle_data(self, d):
        if self.skip: return
        if self.h: self.h[1] += d
        elif self.stack and self.stack[-1]["cell"] is not None: self.stack[-1]["cell"]["x"] += d

def grid(raw):
    rows, hold = [], {}
    for r in raw:
        out, i, cells = [], 0, list(r)
        while cells or i in hold:
            if i in hold:
                n, v = hold[i]; out.append(v)
                if n > 1: hold[i] = (n - 1, v)
                else: del hold[i]
                i += 1; continue
            c = cells.pop(0)
            for k in range(c["c"]):
                v = dict(x=re.sub(r"\s+", " ", c["x"]).strip(), l=c["l"], span=c["c"], head=k == 0)
                out.append(v)
                if c["r"] > 1: hold[i] = (c["r"] - 1, v)
                i += 1
        rows.append(out)
    return rows

def tables(page):
    p = fetch(page); t = Tables(); t.feed(p["text"]); return p, t.out
