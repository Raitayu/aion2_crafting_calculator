"""Deletes the one-shot helper scripts that have already done their job. Run from the repo root.
  python tools/cleanup_tools.py           -> lists what it would delete
  python tools/cleanup_tools.py --apply   -> deletes them (git history keeps every one of them)
Kept: build_html.py, bump_version.py, check_html.py, patch_map.py, make_architecture.py, find_in_scripts.py, compare_scripts.py, split_html.py
Also lists docs/PATCH_MAP.md, which docs/ARCHITECTURE.md replaces; add --patchmap to delete it too."""
import sys, pathlib
root = pathlib.Path.cwd(); T = root / "tools"; apply = "--apply" in sys.argv
DONE = ["add_budget_filter.py", "add_price_patches.py", "add_selftest.py", "add_soul_tracker.py", "cleanup_patches.py", "fix_crit_attack.py", "fix_crit_attack_gc.py",
        "fix_roll_cache.py", "fix_rollout.py", "fold_char_render.py", "fold_damage_base.py", "fold_damage_stage2.py", "fold_rollout.py", "fold_soulbind.py",
        "remove_warmup.py", "split_core.py", "split_damage.py", "tab_registry.py", "tidy_names.py"]
if not T.is_dir(): sys.exit("tools folder not found. Run this from the repo root.")
found = [T / n for n in DONE if (T / n).exists()]
if "--patchmap" in sys.argv and (root / "docs" / "PATCH_MAP.md").exists(): found.append(root / "docs" / "PATCH_MAP.md")
print(("DELETING" if apply else "WOULD DELETE (add --apply)") + " %d files:" % len(found))
for p in found: print("  " + str(p.relative_to(root)))
if apply:
    for p in found: p.unlink()
    print("Done. Commit and push.")
