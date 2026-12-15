"""Align reviewed legacy feature text with cycle ratings. Preview unless --apply is given."""
import argparse
import json
import re
import sqlite3
import time
from collections import Counter
from pathlib import Path

# Reviewed Dec 15. Guard both model and old rating to avoid overwriting later edits.
GROUPS = {
    2000: "T001 T002 T003 T180 T180A T181 T182 V107 V118 V126A V126 V127 V129 T216 TR01A TR01 TR02 TR05 V112",
    3000: ("T008 T009 T010 T011 T012A T012B T012C T012D T012E T013A T013B T013C T013D T013E "
           "T017 T018 T019 T020 T021 T022 T023 T024 T025 T028 T029 T036 T038 T039 T040 T068 "
           "T101 T102 T138 T150 T160 T170 V109 03 08 09 11 12 18"),
    5000: "02",
    6000: "T015 T015B",
}
REVIEWED = {"RD-" + suffix: old for old, models in GROUPS.items() for suffix in models.split()}
FEATURE = re.compile(
    r"(?:Durability|Haltbarkeit|Lebensdauer|Beständigkeit|Dauerhaltbarkeit|耐久性)[:：]\s*"
    r"[≥≧]?(\d[\d.,]*)(K?)\s*(?:cycles|Zyklen|サイクル|回)(?:以上)?"
)


def revised(raw, model, locale, cycles):
    values = json.loads(raw or "[]")
    replacement = {
        "en": f"Durability: ≥{cycles:,} cycles",
        "de": f"Haltbarkeit: ≥{cycles:,} Zyklen".replace(",", "."),
        "ja": f"耐久性：{cycles:,}サイクル以上",
    }[locale]
    for index, item in enumerate(values):
        match = FEATURE.fullmatch(item)
        if not match:
            continue
        previous = int(re.sub(r"[.,]", "", match[1])) * (1000 if match[2] else 1)
        if previous == REVIEWED[model]:
            values[index] = replacement
        elif previous != cycles:
            raise ValueError(f"Unexpected cycle count for {model}/{locale}")
    if values != json.loads(raw or "[]"):
        return json.dumps(values, ensure_ascii=False, separators=(",", ":"))


def changes(db):
    for pid, model, raw, durability in db.execute("SELECT id,model,features,durability FROM products"):
        if model not in REVIEWED:
            continue
        cycles = json.loads(durability or "{}").get("cycles")
        if cycles != (60000 if REVIEWED[model] == 6000 else 50000):
            raise ValueError(f"Check current rating for {model}")
        updated = revised(raw, model, "en", cycles)
        if updated:
            yield "products", pid, "en", updated
        for tid, locale, features in db.execute(
            "SELECT id,locale,features FROM product_translations WHERE product_id=? AND locale IN ('ja','de')", (pid,)
        ):
            updated = revised(features, model, locale, cycles)
            if updated:
                yield "product_translations", tid, locale, updated


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("database", type=Path)
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    path = args.database.resolve(strict=True)
    db = sqlite3.connect(path.as_uri() + ("?mode=rw" if args.apply else "?mode=ro"), uri=True)
    with db:
        db.execute("BEGIN IMMEDIATE" if args.apply else "BEGIN")
        updates = list(changes(db))
        print("Changes:", dict(Counter(item[2] for item in updates)))
        if not args.apply or not updates:
            return
        backup = path.with_name(f"{path.name}.before-life-{time.time_ns()}.backup")
        backup.touch(mode=0o600, exist_ok=False)
        with sqlite3.connect(path.as_uri() + "?mode=ro", uri=True) as source, sqlite3.connect(backup) as dest:
            source.backup(dest)
            if dest.execute("PRAGMA quick_check").fetchone() != ("ok",):
                raise RuntimeError("Backup check failed")
        print("Backup:", backup.name)
        now = int(time.time())
        for table, key, _, features in updates:
            db.execute(f"UPDATE {table} SET features=?,updated_at=? WHERE id=?", (features, now, key))
        if list(changes(db)):
            raise RuntimeError("Cycle life verification failed")


if __name__ == "__main__":
    main()
