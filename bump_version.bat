@echo off
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 ( set PYCMD=py -3 ) else ( set PYCMD=python )
%PYCMD% tools\bump_version.py %* || goto :fail
%PYCMD% tools\check_html.py || goto :fail
%PYCMD% tools\build_html.py || goto :fail
echo.
echo Version set and calculator.html rebuilt. Test it, then commit src and calculator.html.
pause
exit /b 0
:fail
echo.
echo FAILED or cancelled - see messages above. Nothing was built.
pause
exit /b 1
