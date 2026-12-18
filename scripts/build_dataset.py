#!/usr/bin/env python3
"""
Build verified GATE CSE PYQ dataset (2010–2026) for the React test platform.

Source: https://github.com/mandalejayesh10-stack/gate-cse-pyq-archive
(27 complete 65-question GATE CS/IT papers from 2010 to 2026, each 100 marks,
sourced from official papers / practicepaper.in with GATE Overflow discussion links.)
"""

import glob
import html as html_lib
import json
import os
import re
from collections import Counter, defaultdict

SOURCE_DIR = os.environ.get("GATE_SOURCE_DIR", "/tmp/gate-cse-pyq-archive/cache")
OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "data")

OPTION_LETTERS = ["A", "B", "C", "D"]

SUBJECT_MAP = {
    "algorithm": "Algorithms",
    "algorithms": "Algorithms",
    "c programming": "C Programming",
    "compiler design": "Compiler Design",
    "computer network": "Computer Networks",
    "computer networks": "Computer Networks",
    "computer organization": "Computer Organization & Architecture",
    "computer organization and architecture": "Computer Organization & Architecture",
    "data structure": "Data Structures",
    "data structures": "Data Structures",
    "database management system": "Database Management Systems",
    "database management systems": "Database Management Systems",
    "digital logic": "Digital Logic",
    "discrete mathematics": "Discrete Mathematics",
    "engineering mathematics": "Engineering Mathematics",
    "general aptitude": "General Aptitude",
    "operating system": "Operating Systems",
    "operating systems": "Operating Systems",
    "software engg": "Software Engineering",
    "software engineering": "Software Engineering",
    "theory of computation": "Theory of Computation",
    "web technology": "Web Technologies",
    "web technologies": "Web Technologies",
}

SUBJECT_CODES = {
    "General Aptitude": "GA",
    "Engineering Mathematics": "EM",
    "Discrete Mathematics": "DM",
    "Digital Logic": "DL",
    "Computer Organization & Architecture": "COA",
    "C Programming": "C",
    "Data Structures": "DS",
    "Algorithms": "ALGO",
    "Theory of Computation": "TOC",
    "Compiler Design": "CD",
    "Operating Systems": "OS",
    "Database Management Systems": "DBMS",
    "Computer Networks": "CN",
    "Software Engineering": "SE",
    "Web Technologies": "WT",
}

ORGANIZING_INSTITUTES = {
    2010: "IIT Guwahati",
    2011: "IIT Madras",
    2012: "IIT Delhi",
    2013: "IIT Bombay",
    2014: "IIT Kharagpur",
    2015: "IIT Kanpur",
    2016: "IISc Bangalore",
    2017: "IIT Roorkee",
    2018: "IIT Guwahati",
    2019: "IIT Madras",
    2020: "IIT Delhi",
    2021: "IIT Bombay",
    2022: "IIT Kharagpur",
    2023: "IIT Kanpur",
    2024: "IISc Bangalore",
    2025: "IIT Roorkee",
    2026: "IIT Guwahati",
}


def normalize_subject(raw):
    s = (raw or "").strip()
    if not s:
        return "Computer Science"
    return SUBJECT_MAP.get(s.lower(), s)


def normalize_topic(raw):
    s = (raw or "").strip()
    s = re.sub(r"\s+", " ", s)
    return s if s else "General"


def convert_latex_and_html(text):
    if not text:
        return ""
    out = str(text)

    # Fix broken target=_blank" attribute if present
    out = out.replace('target=_blank"', 'target="_blank"')

    # Rewrite relative image URLs to absolute host
    out = re.sub(
        r'(<img\b[^>]*?\bsrc=["\']?)(/wp-content/uploads/)',
        r"\1https://practicepaper.in\2",
        out,
        flags=re.IGNORECASE,
    )

    # Normalize [latex]...[/latex] blocks to $...$ or $$...$$
    def replace_latex(match):
        expr = match.group(1).strip()
        if not expr:
            return ""
        # Normalize HTML entities inside LaTeX cautiously
        expr = expr.replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">")
        # Normalize non-standard KaTeX commands sometimes produced by WordPress plugins
        expr = re.sub(r"\\gt(?![a-zA-Z])", ">", expr)
        expr = re.sub(r"\\lt(?![a-zA-Z])", "<", expr)
        # Escape literal dollar signs inside math just in case
        expr = expr.replace("\r\n", " ").replace("\n", " ")
        # Use display math for large environments
        if any(tok in expr for tok in ("\\begin{array}", "\\begin{pmatrix}", "\\begin{bmatrix}", "\\begin{cases}", "\\begin{aligned}", "\\begin{matrix}")):
            return f" $${expr}$$ "
        return f"${expr}$"

    out = re.sub(r"\[latex\]([\s\S]*?)\[/latex\]", replace_latex, out, flags=re.IGNORECASE)

    # Normalize stray CRLF
    out = out.replace("\r\n", "\n").replace("\r", "\n")
    return out.strip()


def clean_option(raw):
    s = convert_latex_and_html(raw)
    # Strip leading "(A) " or "A. " if accidentally duplicated
    s = re.sub(r"^\s*\([A-D]\)\s*", "", s)
    return s.strip()


def parse_solution(raw_solution):
    if not raw_solution:
        return "", None
    raw = str(raw_solution)
    # Extract GATE Overflow URL if present
    go_url = None
    m = re.search(r'href=["\'](https?://(?:www\.)?gateoverflow\.in/[^"\']+)["\']', raw, flags=re.IGNORECASE)
    if m:
        go_url = html_lib.unescape(m.group(1))

    # Remove the trailing "Click here for detail solution..." link block
    cleaned = re.sub(
        r"(?:<br\s*/?>\s*)*<a[^>]*gateoverflow\.in[^>]*>[\s\S]*?</a>\s*",
        "",
        raw,
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(r"(?:<br\s*/?>\s*)+$", "", cleaned.strip(), flags=re.IGNORECASE)
    cleaned = convert_latex_and_html(cleaned)

    # Check if substantive text remains
    plain = re.sub(r"<[^>]+>", " ", cleaned).strip()
    if len(plain) < 8:
        cleaned = ""

    return cleaned, go_url


def format_num(val):
    if isinstance(val, int):
        return str(val)
    if isinstance(val, float):
        if val.is_integer():
            return str(int(val))
        return f"{val:.4f}".rstrip("0").rstrip(".")
    return str(val)


def parse_paper_info(filename):
    bn = os.path.basename(filename)
    m = re.match(r"gate-cse-(\d{4})(?:-set-(\d+))?\.json$", bn)
    if not m:
        return None
    year = int(m.group(1))
    set_num = int(m.group(2)) if m.group(2) else None
    if year < 2010 or year > 2026:
        return None
    if set_num:
        paper_id = f"{year}-set-{set_num}"
        label = f"GATE CSE {year} (Set {set_num})"
        short_label = f"{year} Set {set_num}"
    else:
        paper_id = f"{year}"
        label = f"GATE CSE {year}"
        short_label = f"{year}"
    return {
        "paperId": paper_id,
        "year": year,
        "set": set_num,
        "label": label,
        "shortLabel": short_label,
        "institute": ORGANIZING_INSTITUTES.get(year, "IIT"),
    }


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    files = sorted(glob.glob(os.path.join(SOURCE_DIR, "gate-cse-20*.json")))
    all_questions = []
    papers = []
    subject_counter = Counter()
    topic_map = defaultdict(Counter)
    type_counter = Counter()

    for fn in files:
        info = parse_paper_info(fn)
        if not info:
            continue

        with open(fn, "r", encoding="utf-8") as f:
            raw_qs = json.load(f)

        paper_qs = []
        paper_types = Counter()
        paper_marks = 0
        paper_inline_sols = 0

        for idx, q in enumerate(raw_qs):
            qtype = (q.get("type") or "MCQ").strip().upper()
            marks = int(q.get("marks") or 1)
            subject = normalize_subject(q.get("tag1"))
            topic = normalize_topic(q.get("tag2"))
            section = "GA" if subject == "General Aptitude" else "CS"
            orig_num = int(q.get("number") or (idx + 1))

            text = convert_latex_and_html(q.get("text") or "")
            options = None
            answer = None
            answer_ranges = None

            if qtype in ("MCQ", "MSQ"):
                raw_opts = q.get("options") or []
                options = [
                    {"key": OPTION_LETTERS[i], "text": clean_option(opt)}
                    for i, opt in enumerate(raw_opts[:4])
                ]
                if qtype == "MCQ":
                    corr_idx = q.get("correct")
                    if isinstance(corr_idx, int) and 0 <= corr_idx < len(options):
                        answer = OPTION_LETTERS[corr_idx]
                    else:
                        continue
                else:
                    corr_set = q.get("correctSet") or []
                    if not isinstance(corr_set, list) or not corr_set:
                        continue
                    answer = sorted(
                        OPTION_LETTERS[i] for i in corr_set if isinstance(i, int) and 0 <= i < len(options)
                    )
            elif qtype == "NAT":
                lo = q.get("ansMin")
                hi = q.get("ansMax")
                if lo is None or hi is None:
                    continue
                lo_f = float(lo)
                hi_f = float(hi)
                if lo_f > hi_f:
                    lo_f, hi_f = hi_f, lo_f
                answer_ranges = [[lo_f, hi_f]]
                if abs(lo_f - hi_f) < 1e-9:
                    answer = format_num(lo_f)
                else:
                    answer = f"{format_num(lo_f)} to {format_num(hi_f)}"
            else:
                continue

            explanation, go_url = parse_solution(q.get("solution"))
            if explanation:
                paper_inline_sols += 1

            has_image = "<img" in text.lower() or (
                bool(options) and any("<img" in o["text"].lower() for o in options)
            )

            qid = f"GATE-{info['paperId']}-Q{orig_num}"
            rec = {
                "id": qid,
                "sourceId": q.get("id"),
                "paperId": info["paperId"],
                "year": info["year"],
                "set": info["set"],
                "originalNumber": orig_num,
                "section": section,
                "subject": subject,
                "subjectCode": SUBJECT_CODES.get(subject, "CS"),
                "topic": topic,
                "type": qtype,
                "marks": marks,
                "negative": round(marks / 3, 4) if qtype == "MCQ" else 0,
                "text": text,
                "options": options,
                "answer": answer,
                "answerRanges": answer_ranges,
                "explanation": explanation,
                "sourceUrl": go_url,
                "hasImage": has_image,
            }
            paper_qs.append(rec)
            paper_types[qtype] += 1
            paper_marks += marks
            subject_counter[subject] += 1
            topic_map[subject][topic] += 1
            type_counter[qtype] += 1

        # Authentic GATE exam order: GA (1–10) first, then CS (1–55)
        paper_qs.sort(key=lambda x: (0 if x["section"] == "GA" else 1, x["originalNumber"]))
        for order_idx, qrec in enumerate(paper_qs, start=1):
            qrec["paperOrder"] = order_idx
            all_questions.append(qrec)

        papers.append({
            **info,
            "questionCount": len(paper_qs),
            "totalMarks": paper_marks,
            "gaCount": sum(1 for x in paper_qs if x["section"] == "GA"),
            "csCount": sum(1 for x in paper_qs if x["section"] == "CS"),
            "types": dict(paper_types),
            "inlineSolutions": paper_inline_sols,
            "durationMinutes": 180,
        })

    # Sort papers newest first for the catalog
    papers.sort(key=lambda p: (p["year"], p["set"] or 0), reverse=True)

    subjects_meta = []
    for subj, count in subject_counter.most_common():
        topics = [
            {"name": tname, "count": tcount}
            for tname, tcount in topic_map[subj].most_common()
        ]
        subjects_meta.append({
            "name": subj,
            "code": SUBJECT_CODES.get(subj, "CS"),
            "questionCount": count,
            "topicCount": len(topics),
            "topics": topics,
        })

    metadata = {
        "generatedFrom": "GATE CSE PYQ Archive (2010–2026) sourced from official papers & GATE Overflow",
        "totalQuestions": len(all_questions),
        "totalPapers": len(papers),
        "yearRange": [2010, 2026],
        "types": dict(type_counter),
        "inlineSolutionsCount": sum(1 for q in all_questions if q["explanation"]),
        "gateOverflowLinksCount": sum(1 for q in all_questions if q["sourceUrl"]),
        "imagesCount": sum(1 for q in all_questions if q["hasImage"]),
        "papers": papers,
        "subjects": subjects_meta,
    }

    q_path = os.path.join(OUT_DIR, "questions.json")
    m_path = os.path.join(OUT_DIR, "metadata.json")
    with open(q_path, "w", encoding="utf-8") as f:
        json.dump(all_questions, f, ensure_ascii=False, separators=(",", ":"))
    with open(m_path, "w", encoding="utf-8") as f:
        json.dump(metadata, f, ensure_ascii=False, indent=2)

    print(f"Built {len(all_questions)} questions across {len(papers)} papers.")
    print(f"Types: {dict(type_counter)}")
    print(f"Inline explanations: {metadata['inlineSolutionsCount']}, GATE Overflow links: {metadata['gateOverflowLinksCount']}")
    print(f"questions.json: {os.path.getsize(q_path) / 1024:.1f} KB")
    print(f"metadata.json: {os.path.getsize(m_path) / 1024:.1f} KB")


if __name__ == "__main__":
    main()
