@echo off
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 ( set PYCMD=py -3 ) else ( set PYCMD=python )
%PYCMD% tools\check_html.py || goto :fail
%PYCMD% tools\build_html.py || goto :fail
echo.
echo calculator.html rebuilt.
pause
exit /b 0
:fail
echo FAILED - see messages above.
pause
exit /b 1
