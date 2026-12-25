@echo off
rem Builds dist\Tech101\Tech101.exe on this PC. Needs Python 3.12.
python -m pip install -r requirements.txt pyinstaller
pyinstaller --noconfirm --clean tech101.spec
echo.
echo Done. The app is in dist\Tech101\Tech101.exe
pause
