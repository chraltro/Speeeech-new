@echo off
echo ========================================
echo  Speeeech Diarization Setup
echo ========================================
echo.

REM Check if Python is installed
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Python not found! Please install Python 3.8+ first.
    echo Download from: https://www.python.org/downloads/
    pause
    exit /b 1
)

echo ✅ Python found
echo.

REM Create virtual environment
echo 📦 Creating virtual environment...
python -m venv venv

REM Activate virtual environment
echo 🔄 Activating virtual environment...
call venv\Scripts\activate.bat

REM Install requirements
echo 📥 Installing requirements (this may take a few minutes)...
pip install --upgrade pip
pip install -r requirements.txt

echo.
echo ========================================
echo  🎉 Setup Complete!
echo ========================================
echo.
echo Next steps:
echo 1. Get a FREE Hugging Face token:
echo    👉 https://huggingface.co/settings/tokens
echo.
echo 2. Accept the Pyannote license:
echo    👉 https://huggingface.co/pyannote/speaker-diarization-3.1
echo.
echo 3. Set your token:
echo    set HUGGING_FACE_TOKEN=your_token_here
echo.
echo 4. Start the server:
echo    python diarization_server.py
echo.
pause