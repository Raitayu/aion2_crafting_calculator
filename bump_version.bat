@echo off
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 ( set PYCMD=py -3 ) else ( set PYCMD=python )
%PYCMD% tools\bump_version.py %* || goto :fail
%PYCMD% tools\check_html.py || goto :fail
%PYCMD% tools\build_html.py || goto :fail
%PYCMD% tools\make_architecture.py || goto :fail
echo.
echo Done: version set, calculator.html rebuilt, docs\ARCHITECTURE.md refreshed.
echo Test it (Self-test), then commit everything that is listed below.
echo.
where git >nul 2>nul
if %errorlevel%==0 git status --short
echo.
pause
exit /b 0
:fail
echo.
echo FAILED or cancelled - see messages above. The steps after the failed one were not run.
pause
exit /b 1
