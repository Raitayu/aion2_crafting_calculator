BUILD STEP KIT - how to install (about 10 minutes)

0. Close the planner. In your repo folder, make sure calculator.html is your CURRENT working version and commit it first
   (the one on GitHub looked older).
1. Unzip this kit INTO the repo folder, keeping the folders:
     tools/            .github/workflows/        build_html.bat        .gitattributes
   Say yes to overwriting .github/workflows/release.yml (it only gains one step).
2. Open a terminal in the repo folder and run, once:
     python tools/split_html.py
   Expected: "Split OK: N script blocks ..." and a new src/ folder. If it prints a mismatch, nothing is written - stop and tell me.
3. Test the round trip:
     python tools/build_html.py
     git status
   calculator.html must NOT show as modified. If it does, stop and tell me.
4. Run  python tools/check_html.py . It will list duplicate patch guards, if any. Fix those in src/scripts/ later.
5. Commit and push everything (src/, tools/, .gitattributes, build_html.bat, .github/, calculator.html).
   The "Check calculator.html" action should turn green.

DAILY USE
  edit a file in src/scripts/  ->  double-click build_html.bat  ->  test with Start Calculator.bat  ->  commit src/ AND calculator.html
  Releases are unchanged: publish a release with a tag equal to APP_VERSION.
  Never edit calculator.html directly; it is regenerated.
