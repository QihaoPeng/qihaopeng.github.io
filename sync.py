"""Refresh the public Scholar additions without modifying curated data.js."""
import argparse
from datetime import datetime, timezone
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys
import unicodedata
from urllib.parse import parse_qs, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

PROFILE = "Wg6UpYIAAAAJ"
URL = f"https://scholar.google.com/citations?user={PROFILE}&hl=en&sortby=pubdate&pagesize=100"
SID = re.compile(re.escape(PROFILE) + r":[\w-]{4,48}", re.ASCII)
RANK = {"Preprint": 1, "Accepted": 2, "Early access": 3, "Journal": 4, "Conference": 4}
DOI = re.compile(r"\b10\.\d{4,9}/[-._;()/:a-zA-Z0-9]+", re.I)
ARXIV = re.compile(r"\barxiv\s*:\s*(\d{4}\.\d{4,5})(?:v\d+)?\b", re.I)


def norm(s):
    return "".join(c for c in unicodedata.normalize("NFKC", s).casefold() if c.isalnum())


def clean(s):
    return " ".join(s.split())


class ProfileParser(HTMLParser):
    """Read visible article titles, authors, venues and years on the first page."""
    def __init__(self):
        super().__init__()
        self.name = ""
        self.rows = []
        self.table = self.closed = False
        self.row = self.field = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        classes = (a.get("class") or "").split()
        if a.get("id") == "gsc_prf_in":
            self.field = (tag, "name")
        elif tag == "tbody" and a.get("id") == "gsc_a_b":
            self.table = True
        elif self.table and tag == "tr" and "gsc_a_tr" in classes:
            self.row = {}
        elif self.row is not None:
            if tag == "a" and "gsc_a_at" in classes:
                target = urlsplit(a.get("href") or "")
                query = parse_qs(target.query)
                sid = query.get("citation_for_view", [""])[0]
                if (target.path != "/citations" or target.netloc not in ("", "scholar.google.com")
                        or query.get("user") != [PROFILE] or not SID.fullmatch(sid)):
                    raise ValueError("Unexpected Scholar profile or article link")
                self.row["scholarId"] = sid
                self.field = (tag, "title")
            elif tag == "div" and "gs_gray" in classes:
                self.field = (tag, "authors" if "authors" not in self.row else "venue")
            elif tag == "td" and "gsc_a_y" in classes:
                self.field = (tag, "year")
            if self.field and self.field[0] == tag:
                self.row[self.field[1]] = ""

    def handle_data(self, data):
        if self.field:
            key = self.field[1]
            if key == "name":
                self.name += data
            elif self.row is not None:
                self.row[key] += data

    def handle_endtag(self, tag):
        if self.field and tag == self.field[0]:
            self.field = None
        if tag == "tr" and self.row is not None:
            if set(self.row) != {"scholarId", "title", "authors", "venue", "year"}:
                raise ValueError("Incomplete Scholar row")
            self.rows.append({k: clean(v) for k, v in self.row.items()})
            self.row = None
        if tag == "tbody" and self.table:
            self.table, self.closed = False, True


def parse_profile(html):
    parser = ProfileParser()
    parser.feed(html)
    parser.close()
    if (norm(parser.name) != "qihaopeng" or not parser.closed or not parser.rows
            or re.search(r"unusual traffic|captcha-form|g-recaptcha|/sorry/index", html, re.I)):
        raise ValueError("Missing profile, challenge or unexpected markup")
    return parser.rows


def topic(title):
    if re.search(r"rydberg|atomic|quantum receiver", title, re.I):
        return "Atomic receivers"
    if re.search(r"afdm|isac|ofdm|otfs|waveform|sensing|radar", title, re.I):
        return "Sensing & waveforms"
    if re.search(r"cell[- ]?free|massive mimo", title, re.I):
        return "Cell-free MIMO"
    return "Wireless networks"


def candidate(row, current_year):
    name, byline, venue = row["title"], row["authors"], row["venue"]
    if (not re.fullmatch(r"\d{4}", row["year"]) or not 2000 <= int(row["year"]) <= current_year + 1
            or not 8 <= len(name) <= 500 or not venue or len(venue) > 420 or len(byline) > 800
            or re.search(r"[<>{}\\\x00-\x08\u202a-\u202e]|https?://(?!doi\.org/)", name+byline+venue, re.I)):
        return
    authors = [clean(s) for s in byline.split(",") if clean(s)]
    if not any(norm(a) in {"qpeng", "qihaopeng"} for a in authors):
        return
    authors = ["Qihao Peng" if norm(a) in {"qpeng", "qihaopeng"} else a for a in authors]
    if authors[-1] in ("…", "...", "et al."):
        authors[-1] = "et al."
    venue = re.sub(r",\s*" + row["year"] + r"$", "", venue).strip()
    if re.search(r"\b(patent|thesis|dissertation|dataset|erratum|correction|withdrawn|retracted|editorial)\b", venue+" "+name, re.I):
        return
    doi = DOI.search(venue)
    arxiv = ARXIV.search(venue)
    paper = dict(id="gs-" + row["scholarId"].split(":")[1], scholarId=row["scholarId"],
                 title=name, year=int(row["year"]), authors=authors, topic=topic(name))
    if doi:
        paper["doi"] = doi[0].rstrip(".,;")
        venue = re.sub(r"\s*,?\s*(?:doi:\s*|https://doi.org/)?"+re.escape(doi[0]), "", venue, flags=re.I).strip()
    if arxiv:
        paper.update(venue="arXiv", arxiv=arxiv[1], status="Preprint")
    elif re.search(r"Preprint|TechRxiv|Authorea|SSRN", venue, re.I):
        paper.update(venue=venue, status="Preprint")
    elif re.search(r"\b(conference|symposium|workshops?|congress|summit|GLOBECOM|PIMRC|ICC|ICASSP|VTC|WCNC)\b", venue, re.I):
        paper.update(venue=venue, booktitle=venue, status="Conference")
    elif re.search(r"\b(Transactions|Journal|Magazine|Letters|IEEE Access|Nature|Science|Communications|Sensors|Proceedings of the IEEE)\b", venue, re.I):
        issue = re.search(r"\s+(\d{1,4})(?:\s*\((\d+)\))?,\s*(\d+)(?:\s*[-–]\s*(\d+))?$", venue)
        if issue:
            volume, number, start, end = issue.groups()
            paper.update(venue=venue[:issue.start()], status="Journal", volume=volume)
            if number:
                paper["issue"] = number
            if end:
                paper["pages"] = f"{start}–{end}"
            else:
                paper["article"] = start
        elif not venue.endswith(("…", "...")):
            paper.update(venue=venue, status="Early access")
        else:
            return
    else:
        return
    return paper


def keys(p):
    result = {("title", norm(p["title"]))}
    for field in ("scholarId", "doi", "arxiv"):
        if p.get(field):
            value = p[field].strip()
            result.add((field, value if field == "scholarId" else value.casefold()))
    return result


def author_key(author):
    parts = author.casefold().split()
    return parts[0][0]+norm(parts[-1]) if parts and len(parts) > 1 else ""


def merge(base, previous, rows, current_year):
    curated = {p["id"]: p for p in base}
    papers = curated.copy()
    by_key = {}
    collaborators = {author_key(a) for p in base for a in p["authors"]} - {"qpeng", "", "eal"}
    for p in base:
        for key in keys(p):
            by_key[key] = p["id"]

    def add(p):
        matches = {by_key[k] for k in keys(p) if k in by_key}
        if p["id"] in papers:
            matches.add(p["id"])
        if len(matches) > 1:
            return
        k = next(iter(matches), p["id"])
        if k in papers:
            old = papers[k]
            if RANK[p["status"]] <= RANK[old["status"]]:
                return
            if old["status"] == "Accepted" and ((old.get("kind") == "conference") != (p["status"] == "Conference")):
                return
            if any(old.get(field) and p.get(field) and old[field].lower() != p[field].lower()
                   for field in ("doi", "arxiv")):
                return
            upgraded = {**old, **p}
            for field in ("id", "title", "authors", "topic", "doi", "arxiv"):
                if old.get(field):
                    upgraded[field] = old[field]
            p = upgraded
        papers[k] = p
        for key in keys(p):
            by_key[key] = k

    for p in previous:
        add(p)
    for row in rows:
        p = candidate(row, current_year)
        if not p:
            continue
        if not any(k in by_key for k in keys(p)):
            known = any(author_key(a) in collaborators for a in p["authors"])
            relevant = re.search(r"wireless|MIMO|AFDM|ISAC|OFDM|OTFS|URLLC|Rydberg|6G|beamforming|satellite|radio|UAV|modulation|non.orthogonal|network|communications", p["title"]+" "+p["venue"], re.I)
            if not known and not (relevant and "qihao peng" in row["authors"].casefold()):
                continue
        add(p)
    return sorted((p for k, p in papers.items() if p != curated.get(k)),
                  key=lambda p: -p["year"])


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def fetch():
    req = Request(URL, headers={"User-Agent": "QihaoPeng-Publications/1.0 (+https://qihaopeng.github.io/)"})
    with build_opener(NoRedirect).open(req, timeout=30) as response:
        if response.status != 200 or response.headers.get_content_type() != "text/html":
            raise ValueError("Unexpected response")
        raw = response.read(2_000_000)
        if len(raw) == 2_000_000:
            raise ValueError("Truncated Scholar response")
        encoding = response.headers.get_content_charset() or 'utf-8'
        try:
            return raw.decode(encoding)
        except UnicodeDecodeError:
            # Some English profile pages contain a lone non-breaking space.
            return re.sub(rb"(?<![\x80-\xff])\xa0", b" ", raw).decode("utf-8")


def sync(root=Path("."), source=None):
    data = (root/"data.js").read_text(encoding="utf-8").strip()
    base = json.loads(data.removeprefix("window.ACADEMIC = ").rstrip(";"))["papers"]
    dest = root/"scholar.json"
    prior = json.loads(dest.read_text(encoding="utf-8")) if dest.exists() else {"profile":PROFILE, "papers":[]}
    if prior["profile"] != PROFILE or not isinstance(prior["papers"], list):
        raise ValueError("Incorrect profile cache")
    rows = parse_profile(source.read_text(encoding="utf-8") if source else fetch())
    ids = {r["scholarId"] for r in rows}
    if len(ids) < min(10, len(base)) or not any(p.get("scholarId") in ids for p in base+prior["papers"]):
        raise ValueError("Insufficient overlap with known profile")
    today = datetime.now(timezone.utc).date()
    if sum(bool(candidate(r, today.year)) for r in rows) < min(5, len(base)):
        raise ValueError("No usable article metadata or unexpected layout")
    papers = merge(base, prior["papers"], rows, today.year)
    result = {"profile": PROFILE, "checked": today.isoformat(), "papers": papers, "source": "Google Scholar"}
    tmp = dest.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(result, indent=2, ensure_ascii=False)+"\n", encoding="utf-8")
    tmp.replace(dest)
    print(f"{len(rows)} Scholar rows, {len(base)} curated papers, {len(papers)} additions or upgrades")
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--from-html", type=Path, help="Use a local saved profile instead of the network")
    try:
        sync(source=parser.parse_args().from_html)
    except Exception as e:
        print(f"Scholar sync failed. Existing files unchanged. {e}", file=sys.stderr)
        sys.exit(1)
