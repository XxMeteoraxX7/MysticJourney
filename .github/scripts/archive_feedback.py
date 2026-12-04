"""Archive the guide's public feedback export. Run from the guide checkout."""
# Copyright 2026 StealthyPsycho (Vioi). All rights reserved in original contributions.

from collections import defaultdict
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import time
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from uuid import UUID

BRANCH = "player-feedback"
MARKER = "<!-- Mystic Journey public feedback archive v1 -->"
README = f"""{MARKER}
# Mystic Journey player feedback

The guide copies public display names and comments here every 30 minutes.
Open [recent reviews](latest/reviews.json) or [recent change requests and bug reports](latest/feedback.json).
Earlier public entries are grouped by month in the `archive` directory when available.
The live boards update immediately. The archive reflects moderation on its next successful run.
Commit history can retain previously public text.

[Reviews](https://xxmeteoraxx7.github.io/MysticJourney/#reviews) · [Change requests and bugs](https://xxmeteoraxx7.github.io/MysticJourney/#feedback)
"""
PAGE_SIZE = 100
RECORDS_PER_FILE = 500
MANAGED = re.compile(r"(?:latest/(?:reviews|feedback)|archive/(?:reviews|feedback)/\d{4}-\d{2}-\d{4,})\.json")
ISO_UTC = re.compile(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?Z")


def public_fields(entry):
    """Copy only the public schema, even if an upstream response grows new fields."""
    if not isinstance(entry, dict):
        raise ValueError("Unexpected comment format")
    result = {key: entry.get(key) for key in ("id", "kind", "name", "comment", "createdAt")}
    if not all(isinstance(value, str) for value in result.values()):
        raise ValueError("Unexpected public field type")
    try:
        identifier = UUID(result["id"])
    except ValueError:
        raise ValueError("Unexpected public entry identifier") from None
    if str(identifier) != result["id"] or identifier.version != 4:
        raise ValueError("Unexpected public entry identifier")
    if result["kind"] not in ("review", "change", "bug") or not ISO_UTC.fullmatch(result["createdAt"]):
        raise ValueError("Unexpected public type or date")
    if not 1 <= len(result["name"]) <= 60 or not 1 <= len(result["comment"]) <= 3000:
        raise ValueError("Unexpected public text length")
    return result


def collect_pages(fetch):
    cursor = None
    seen = set()
    entries = []
    while True:
        page = fetch(cursor)
        if not isinstance(page, dict) or "nextCursor" not in page:
            raise ValueError("Incomplete export envelope")
        rows = page.get("comments")
        if not isinstance(rows, list) or len(rows) > PAGE_SIZE:
            raise ValueError("Invalid export page")
        for item in rows:
            entry = public_fields(item)
            if entry["id"] in seen:
                raise ValueError("Duplicate entry across export pages")
            seen.add(entry["id"])
            entries.append(entry)
        next_cursor = page["nextCursor"]
        if next_cursor is None:
            return entries
        if not rows or not isinstance(next_cursor, str) or not re.fullmatch(r"[1-9]\d{0,18}", next_cursor):
            raise ValueError("Invalid export cursor")
        if int(next_cursor) <= int(cursor or 0):
            raise ValueError("Export cursor did not advance")
        cursor = next_cursor


def get_origin():
    config = Path("assets/feedback-service.js").read_text()
    assignment = re.search(
        r"""^\s*export\s+const\s+FEEDBACK_ORIGIN\s*=\s*(["'])(https://[A-Za-z0-9.-]+)/?\1\s*;?\s*$""",
        config, re.MULTILINE,
    )
    if not assignment:
        raise ValueError("An HTTPS FEEDBACK_ORIGIN is required")
    return assignment[2]


def fetch_page(origin, cursor):
    params = {"limit": str(PAGE_SIZE)}
    if cursor is not None:
        params["after"] = cursor
    request = Request(origin + "/v1/export?" + urlencode(params), headers={
        "Accept": "application/json", "Cache-Control": "no-cache",
        "User-Agent": "MysticJourney-Player-Feedback/1.0",
    })
    for attempt in range(3):
        try:
            response = urlopen(request, timeout=20)
            break
        except HTTPError as error:
            with error:
                if attempt == 2 or error.code not in (429, 500, 502, 503, 504, 520, 521, 522, 523, 524):
                    raise
                retry_after = error.headers.get("Retry-After")
                delay = 2 ** (attempt + 1)
                if retry_after is not None:
                    if not re.fullmatch(r"[0-9]{1,2}", retry_after) or int(retry_after) > 30:
                        raise
                    delay = max(delay, int(retry_after))
            time.sleep(delay)
    with response:
        if response.headers.get_content_type() != "application/json":
            raise ValueError("Unexpected export response")
        raw = response.read(4_000_001)
        if len(raw) > 4_000_000:
            raise ValueError("Export response exceeds size limit")
        return json.loads(raw)


def json_file(value):
    return (json.dumps(value, indent=2, ensure_ascii=False) + "\n").encode("utf-8")


def snapshot(entries):
    files = {}
    latest = {"reviews": [], "feedback": []}
    months = defaultdict(list)
    for item in entries:
        board = "reviews" if item["kind"] == "review" else "feedback"
        latest[board].append(item)
        months[(board, item["createdAt"][:7])].append(item)

    for board, items in latest.items():
        files[f"latest/{board}.json"] = json_file({"comments": items[-50:][::-1], "nextCursor": None})
    for (board, month), items in months.items():
        for start in range(0, len(items), RECORDS_PER_FILE):
            number = start // RECORDS_PER_FILE + 1
            files[f"archive/{board}/{month}-{number:04}.json"] = json_file(
                {"comments": items[start:start + RECORDS_PER_FILE]}
            )
    return files


def publish(files):
    with tempfile.TemporaryDirectory() as tmp:
        env = {**os.environ, "GIT_INDEX_FILE": str(Path(tmp) / "index")}
        def git(*args, data=None):
            proc = subprocess.run(["git", *args], input=data, env=env, check=True, stdout=subprocess.PIPE)
            return proc.stdout

        ref = f"refs/heads/{BRANCH}"
        status = subprocess.run(["git", "ls-remote", "--exit-code", "--heads", "origin", ref],
                                env=env, stdout=subprocess.DEVNULL).returncode
        if status not in (0, 2):
            raise RuntimeError("Unable to read archive branch")

        parent = None
        if status == 0:
            git("fetch", "--no-tags", "--depth=1", "origin", ref)
            parent = git("rev-parse", "FETCH_HEAD").decode().strip()
            if MARKER.encode() not in git("show", parent + ":README.md").splitlines()[:1]:
                raise ValueError("Existing branch is not the managed player feedback archive")
            git("read-tree", parent)
            old_paths = set(git("ls-files", "-z").decode().split("\0"))
            for path in sorted(old_paths - files.keys()):
                if MANAGED.fullmatch(path):
                    git("update-index", "--force-remove", "--", path)
        else:
            git("read-tree", "--empty")
            files = {"README.md": README.encode("utf-8"), **files}

        for path, content in files.items():
            sha = git("hash-object", "-w", "--stdin", data=content).decode().strip()
            git("update-index", "--add", "--cacheinfo", f"100644,{sha},{path}")
        tree = git("write-tree").decode().strip()
        if parent and tree == git("rev-parse", parent + "^{tree}").decode().strip():
            print("Public feedback is up to date.")
            return
        commit = git("-c", "user.name=github-actions[bot]", "-c",
                     "user.email=41898282+github-actions[bot]@users.noreply.github.com",
                     "commit-tree", tree, *(["-p", parent] if parent else []),
                     "-m", "Sync public player feedback").decode().strip()
        git("push", "origin", f"{commit}:{ref}")


if __name__ == "__main__":
    origin = get_origin()
    comments = collect_pages(lambda cursor: fetch_page(origin, cursor))
    publish(snapshot(comments))
    print(f"Verified the archive for {len(comments)} public entries.")
