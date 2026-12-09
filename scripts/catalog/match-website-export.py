"""Read only exact catalog matches from a local Amazon US Active or Available export."""
import csv
import hashlib
import io
import json
import re
import sys
import zipfile
from contextlib import ExitStack
from datetime import date
from pathlib import Path


def matches(path, wanted, active):
    with ExitStack() as stack:
        if path.stat().st_size > 128 * 1024**2:
            raise ValueError("oversized export")
        source = stack.enter_context(path.open("rb"))
        digest = hashlib.sha256()
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(chunk)
        source.seek(0)
        if path.suffix.lower() == ".zip":
            archive = stack.enter_context(zipfile.ZipFile(source))
            entries = archive.infolist()
            if len(entries) != 1 or not entries[0].filename.lower().endswith(".csv") or entries[0].file_size > 128 * 1024**2:
                raise ValueError("expected one bounded CSV")
            raw = stack.enter_context(archive.open(entries[0]))
        else:
            raw = source
        rows = csv.DictReader(io.TextIOWrapper(raw, encoding="utf-8-sig", newline=""))
        fields = rows.fieldnames or []
        required = {"ASIN List", "Campaign Id", "Campaign Name", "Campaign Start Date",
                    "Campaign End Date", "Commission Rate", "Budget Remaining"}
        if not required.issubset(fields) or len(set(fields)) != len(fields) or active == ("Available Slot" in fields):
            raise ValueError("wrong export type or columns")
        csv.field_size_limit(8 * 1024**2)
        seen = set()
        count = 0
        result = []
        for row in rows:
            count += 1
            matches = wanted.intersection(a.strip() for a in row["ASIN List"].strip().strip("[]").split(","))
            if not matches:
                continue
            campaign = row["Campaign Id"]
            if not re.fullmatch(r"amzn1\.campaign\.[A-Z0-9]+", campaign):
                raise ValueError("unexpected campaign ID")
            rate = row["Commission Rate"].strip()
            bonus = float(rate[:-1])/100 if re.fullmatch(r"\d+(?:\.\d+)?%", rate) else None
            budget = row["Budget Remaining"].strip()
            funded = float(budget) > 0 if re.fullmatch(r"-?\d+(?:\.\d+)?", budget) else None
            for asin in sorted(matches):
                if (campaign, asin) in seen:
                    raise ValueError("ambiguous duplicate campaign/product")
                seen.add((campaign, asin))
                result.append(dict(campaignId=campaign, asin=asin, name=row["Campaign Name"],
                                   start=date.fromisoformat(row["Campaign Start Date"]).isoformat(),
                                   end=date.fromisoformat(row["Campaign End Date"]).isoformat(),
                                   bonus=bonus if bonus is not None and bonus <= 1 else None, funded=funded,
                                   slots=row.get("Available Slot")))
        if not count:
            raise ValueError("empty export")
        return dict(count=count, matches=result, sha256=digest.hexdigest())


if __name__ == "__main__":
    print(json.dumps(matches(Path(sys.argv[1]), set(json.load(sys.stdin)), sys.argv[2] == "active")))
