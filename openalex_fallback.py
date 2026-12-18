"""Append corroborated OpenAlex records if the Scholar profile is unavailable."""
import html
import json
import re
import unicodedata
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen

AUTHOR = "https://openalex.org/A5011818025"
ORCID = "https://orcid.org/0000-0002-7305-4646"
SURREY = "https://openalex.org/I28290843"
URL = ("https://api.openalex.org/works?filter=author.id:A5011818025&per_page=100"
       "&sort=publication_date:desc&select=id,title,doi,publication_year,authorships,"
       "type,primary_location,biblio,is_retracted")
STATUS = {"article": "Journal", "conference-paper": "Conference", "preprint": "Preprint"}


def clean(s):
    return " ".join(html.unescape(re.sub(r"<[^>]*>", "", str(s or ""))).split())


def norm(s):
    return "".join(c for c in unicodedata.normalize("NFKD", clean(s).casefold()) if c.isalnum())


def keys(p):
    doi = re.sub(r"^(?:https?://(?:dx\.)?doi\.org/|doi:\s*)", "", clean(p.get("doi")).lower())
    arxiv = clean(p.get("arxiv")).lower() or (doi if doi.startswith("10.48550/arxiv.") else "")
    arxiv = re.sub(r"^(?:arxiv:\s*|10\.48550/arxiv\.|https?://arxiv\.org/abs/)", "", arxiv)
    ids = {"doi": doi, "arxiv": re.sub(r"v\d+$", "", arxiv), "title": norm(p["title"]),
           "oa": p.get("openalexId"), "id": p.get("id")}
    return {(k, v) for k, v in ids.items() if v}


def topic(title):
    t = norm(title)
    if "rydberg" in t or "atomic" in t:
        return "Atomic receivers"
    if "cellfree" in t and "mimo" in t:
        return "Cell-free MIMO"
    if any(k in t for k in ("sensing", "isac", "waveform", "afdm", "otfs", "ofdm")):
        return "Sensing & waveforms"
    return "Wireless networks"


def candidate(w, known):
    wid = (w.get("id") or "").rsplit("/", 1)[-1]
    status = STATUS.get(w.get("type"))
    title, year = clean(w.get("title")), w.get("publication_year")
    doi = clean(w.get("doi")).lower().removeprefix("https://doi.org/")
    if (not status or w.get("is_retracted") is not False or not re.fullmatch(r"W\d+", wid)
            or not title or not isinstance(year, int) or not re.fullmatch(r"10\.\d{4,9}/[-._;()/a-z0-9:]+", doi)):
        return None
    people = w.get("authorships") or []
    authors = [clean((a.get("author") or {}).get("display_name")) for a in people]
    mine = [a for a in people if (a.get("author") or {}).get("id") == AUTHOR]
    if len(mine) != 1 or not all(authors) or len(authors) >= 100:
        return None
    me = mine[0]
    if (norm(me["author"].get("display_name")) != "qihaopeng"
            or any(x and x != ORCID for x in (me.get("raw_orcid"), me["author"].get("orcid")))):
        return None
    # OpenAlex can infer an ORCID at profile level. Require independent evidence on the work.
    at_surrey = any(i.get("id") == SURREY for i in me.get("institutions") or [])
    if not at_surrey and not any(norm(name) in known for name in authors):
        return None
    loc = w.get("primary_location") or {}
    venue = clean((loc.get("source") or {}).get("display_name") or loc.get("raw_source_name"))
    ax = re.fullmatch(r"10\.48550/arxiv\.(\d{4}\.\d{4,5})(?:v\d+)?", doi)
    if ax:
        status, venue = "Preprint", "arXiv"
    if not venue:
        return None
    p = dict(id="oa-" + wid.lower(), openalexId=wid, source="OpenAlex", title=title,
             authors=authors, year=year, venue=venue, status=status, topic=topic(title))
    if ax:
        p["arxiv"] = ax[1]
    else:
        p["doi"] = doi
    b = w.get("biblio") or {}
    for key in ("volume", "issue"):
        if b.get(key):
            p[key] = clean(b[key])
    first, last = clean(b.get("first_page")), clean(b.get("last_page"))
    if first and last and first != last and (first, last) != ("1", "1"):
        p["pages"] = first + "–" + last
    return p


def merge(base, state, works):
    old = state["papers"]
    known = {norm(n) for p in base for n in p["authors"]} - {"qihaopeng", "pengqihao", ""}
    seen = set().union(*(keys(p) for p in base + old))
    additions = []
    for w in sorted(works, key=lambda x: x.get("type") == "preprint"):
        p = candidate(w, known)
        if p and not seen.intersection(keys(p)):
            additions.append(p)
            seen.update(keys(p))
    if additions:
        state["papers"] = sorted(additions, key=lambda p: -p["year"]) + old
    state.update(source="OpenAlex", fallbackChecked=datetime.now(timezone.utc).date().isoformat())
    return len(additions)


def main():
    data = Path("data.js").read_text(encoding="utf-8-sig")
    base = json.loads(data.split("=", 1)[1].strip().rstrip(";"))["papers"]
    dest = Path("scholar.json")
    state = (json.loads(dest.read_text(encoding="utf-8-sig")) if dest.exists() else
             {"profile": "Wg6UpYIAAAAJ", "checked": None, "papers": []})
    if not base or state.get("profile") != "Wg6UpYIAAAAJ" or not isinstance(state.get("papers"), list):
        raise ValueError("Invalid publication cache")
    state.setdefault("checked", None)
    with urlopen(Request(URL, headers={"Accept": "application/json"}), timeout=30) as res:
        works = json.load(res)["results"]
    if not isinstance(works, list) or not works:
        raise ValueError("OpenAlex returned no records")
    n = merge(base, state, works)
    payload = json.dumps(state, ensure_ascii=False, indent=2) + "\n"
    if not dest.exists() or dest.read_text(encoding="utf-8") != payload:
        tmp = dest.with_suffix(".json.tmp")
        tmp.write_text(payload, encoding="utf-8")
        tmp.replace(dest)
    print(f"OpenAlex fallback: {len(works)} candidates, {n} new. Last Scholar success unchanged.")


if __name__ == "__main__":
    main()
