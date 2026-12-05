# Building, testing and releasing

The Windows program is built automatically by GitHub Actions when you publish a release. You only build by hand for local testing.

## How the project is laid out

| Path | What it is |
|---|---|
| `src/page.html` | The page: HTML, styles, and `@@name.js@@` lines that mark where each script goes. The order of those lines is the load order. |
| `src/scripts/` | The code, one file per feature. Files ending in `a-...` hold only data (for example `20a-recipes-data.js`) and load right before the script that uses them. |
| `calculator.html` | The built page. It is generated, so never edit it by hand. It stays committed because the Windows build and the Python launcher use it. |
| `local_planner.py` | The local relay and web server. |
| `tools/` | Build, check and helper scripts. |
| `docs/ARCHITECTURE.md` | Generated list of scripts, load order and patch layers. |
| `.github/workflows/release.yml` | The release build. |

## Everyday workflow

1. Edit the file that defines the thing you are changing in `src/scripts/`. Do not add a new script that wraps an existing function.
2. Run `build_html.bat` (or `python tools/build_html.py`) to rebuild `calculator.html`.
3. Run `python tools/check_html.py`. It fails on missing files, files `page.html` does not use, a file placed twice, and duplicate patch guards.
4. Run `bump_version.bat 16.1` (use your new number). It sets `APP_VERSION` in `src/scripts/01a-data-constants.js` and the version in the page title, runs the check, and rebuilds `calculator.html`. It refuses a version that is not higher than the current one.
5. Start the page with `Start Calculator.bat`, click **Self-test**, and open the tabs you changed. Check the browser console (F12) for red errors.
6. Run `python tools/make_architecture.py` to refresh `docs/ARCHITECTURE.md`.
7. Commit `src/`, `calculator.html` and `docs/`, then push.

## Tools

| Tool | What it does |
|---|---|
| `tools/build_html.py` | Builds `calculator.html` from `src/`. |
| `tools/check_html.py` | Checks the sources. |
| `tools/bump_version.py` | Sets the version (use `--sync` to copy the current version into the title). |
| `tools/make_architecture.py` | Regenerates `docs/ARCHITECTURE.md`. |
| `tools/find_in_scripts.py` | Searches every script at once. |
| `tools/outline_big.py` | Lists big data tables and very long lines in one script. |

## Publish a release (automatic build)

1. Make sure the version is set and everything is committed and pushed to `main` (see the workflow above). The release tag must match `APP_VERSION`, so version `16.0` is released with the tag `16.0` (a leading `v` is accepted).
2. On GitHub, go to Releases and choose Draft a new release.
3. In "Choose a tag", type the new version, choose "Create new tag on publish", and set the target to `main`.
4. Add a title and notes, then publish.
5. Open the Actions tab and watch the "Build Windows release" run. It takes about five minutes.
6. When it finishes, `AION2CraftPlanner-<tag>.zip` is attached to the release automatically. Do not upload a zip yourself.
7. Download the zip, extract the whole folder, run `AION2CraftPlanner.exe`, click Fetch Prices, look up a character, then click **Exit app**.

The page compares its own version with the newest release tag and shows an update banner when the release is newer.

Pushing commits alone does not build anything. Only publishing a release, or running the workflow by hand, does.

## What the workflow does

The workflow runs on Windows with Python 3.12. It runs `tools/check_html.py` and `tools/build_html.py` (so the program always contains a freshly built page), installs PyInstaller, builds the `--onedir` program with `calculator.html` bundled in, zips the `AION2CraftPlanner` folder, saves the zip as a workflow artifact, and attaches it to the release.

You can also start it from the Actions tab with "Run workflow". That run builds `AION2CraftPlanner-test.zip` as an artifact only and does not touch any release.

If a build fails, open the failed run in the Actions tab to read the error. After you fix the cause, publish the release again: delete the release and its tag, then recreate it.

## Build the program by hand (optional)

This needs Windows and Python 3.10 or newer.

1. Close any running copy of the planner.
2. Run `build_exe.bat` in the repository folder. It creates a private `.venv`, installs PyInstaller and builds.
3. The finished program is the folder `dist\AION2CraftPlanner\`.
4. Test it: run `AION2CraftPlanner.exe`, click Fetch Prices, then **Exit app**.

Do not commit `dist/`, `build/` or `.venv/`. The `.gitignore` excludes them.

## Run without building

For quick tests, run `python local_planner.py` (or double-click `Start Calculator.bat` on Windows) in the repository folder. Do not open `calculator.html` directly, because fetching prices and characters needs the local relay.
