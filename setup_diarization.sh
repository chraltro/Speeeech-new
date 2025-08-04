#!/bin/bash

echo "========================================"
echo " Speeeech Diarization Setup"
echo "========================================"
echo

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python3 not found! Please install Python 3.8+ first."
    echo "Visit: https://www.python.org/downloads/"
    exit 1
fi

echo "✅ Python found"
echo

# Create virtual environment
echo "📦 Creating virtual environment..."
python3 -m venv venv

# Activate virtual environment
echo "🔄 Activating virtual environment..."
source venv/bin/activate

# Install requirements
echo "📥 Installing requirements (this may take a few minutes)..."
pip install --upgrade pip
pip install -r requirements.txt

echo
echo "========================================"
echo " 🎉 Setup Complete!"
echo "========================================"
echo
echo "Next steps:"
echo "1. Get a FREE Hugging Face token:"
echo "   👉 https://huggingface.co/settings/tokens"
echo
echo "2. Accept the Pyannote license:"
echo "   👉 https://huggingface.co/pyannote/speaker-diarization-3.1"
echo
echo "3. Set your token:"
echo "   export HUGGING_FACE_TOKEN=your_token_here"
echo
echo "4. Start the server:"
echo "   python3 diarization_server.py"
echo