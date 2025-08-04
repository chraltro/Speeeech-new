# 🎵 Speeeech - AI Audio Transcription

A beautiful, 8-bit inspired web application for transcribing audio using OpenAI's speech-to-text technology. Features clickable word-level playback, AI-powered text structuring, and multiple export formats.

## ✨ Features

- **🎤 Audio Recording** - Record directly in the browser with real-time waveform display
- **📁 File Upload** - Support for MP3, MP4, WAV, M4A, WEBM files (up to 25MB)
- **🎯 Word-Level Playback** - Click on any word to jump to that point in the audio
- **🧠 AI Text Structuring** - Use ChatGPT to organize transcriptions into logical sections
- **💾 Multiple Export Formats** - TXT, JSON, SRT, VTT, DOCX, PDF
- **🌍 Auto Language Detection** - Automatically detect the spoken language
- **💿 Local Storage** - Keep your transcriptions saved locally
- **🎨 8-bit Retro Theme** - Beautiful blue and orange pixel-perfect design
- **📱 Responsive Design** - Works on desktop, tablet, and mobile

## 🚀 Quick Start

### Prerequisites

1. **OpenAI API Key** - You'll need an OpenAI API key with access to:
   - Audio transcription models (gpt-4o-transcribe, whisper-1)
   - Chat models (gpt-4 or gpt-3.5-turbo) for text structuring

### Setup

1. **Clone or download** this repository
2. **Open `index.html`** in your web browser (modern browser required)
3. **Add your API key**:
   - Click the ⚙️ **SETTINGS** button
   - Enter your OpenAI API key (starts with `sk-`)
   - Click **💾 SAVE**

### Usage

#### Recording Audio
1. Click the **🎤 RECORD** tab
2. Click **🎤 START RECORDING**
3. Speak into your microphone
4. Click **⏹️ STOP** when finished
5. Click **🚀 TRANSCRIBE**

#### Uploading Audio Files
1. Click the **📁 UPLOAD** tab
2. Drag and drop an audio file or click to browse
3. Select your audio file (MP3, MP4, WAV, M4A, WEBM)
4. Click **🚀 TRANSCRIBE**

#### Using Transcriptions
- **Word Playback**: Click any word to jump to that point in the audio
- **AI Structure**: Click **🧠 AI STRUCTURE** to organize text into sections
- **Export**: Click **💾 EXPORT** to save in various formats
- **Settings**: Customize language, model, and prompts

## 🔧 Configuration

### Models Available
- **GPT-4o Transcribe** - Highest quality, fastest (recommended)
- **GPT-4o Mini** - Good quality, very fast
- **Whisper-1** - Supports word-level timestamps for clickable playback

### Language Support
Auto-detection or manual selection from 50+ languages including:
- English, Spanish, French, German, Italian
- Portuguese, Russian, Japanese, Korean, Chinese
- And many more...

### Export Formats
- **TXT** - Plain text
- **JSON** - Structured data with timestamps
- **SRT** - Subtitle format for videos
- **VTT** - Web video text tracks
- **DOCX** - Word document (basic)
- **PDF** - PDF document (basic text)

## 💾 Local Storage

The app saves:
- Your API key (encrypted locally)
- App settings and preferences
- Up to 50 recent transcriptions
- Custom prompts for better accuracy

All data is stored locally in your browser and never sent to external servers (except OpenAI for transcription).

## 🔒 Privacy & Security

- **API keys** are stored locally and encrypted
- **Audio files** are sent only to OpenAI for processing
- **No tracking** or analytics
- **No server** required - runs entirely in your browser
- **Open source** - inspect the code yourself

## 🛠️ Technical Details

Built with:
- **Vanilla JavaScript** - No frameworks, lightweight
- **Web Audio API** - For recording and playback
- **OpenAI API** - For transcription and AI structuring
- **CSS Grid/Flexbox** - Responsive design
- **LocalStorage** - Client-side data persistence

### Browser Requirements
- Modern browser with JavaScript enabled
- Microphone access for recording
- Web Audio API support (Chrome, Firefox, Safari, Edge)

## 🚀 Future Cloud Version

This local version is designed to be easily converted to a cloud service with:
- User authentication
- Cloud storage sync
- Team collaboration
- Advanced analytics
- Subscription billing
- API rate limiting
- Enhanced security

## 🎨 Customization

### Themes
The app uses CSS custom properties for easy theming. Modify `styles.css` to change:
- Colors (blue/orange scheme)
- Fonts (8-bit pixel font)
- Animations and effects
- Layout and spacing

### Configuration
Edit `config.js` to modify:
- API endpoints
- Model preferences  
- Storage limits
- Feature flags
- Export options

## 📝 Tips for Better Transcriptions

1. **Use clear audio** - Reduce background noise
2. **Speak clearly** - Avoid mumbling or speaking too fast
3. **Add context** - Use custom prompts for technical terms
4. **Choose right model** - GPT-4o for quality, Whisper-1 for timestamps
5. **Set language** - Manual selection for better accuracy

## 🆚 vs GoodTape

**Speeeech Advantages:**
- ✅ Word-level clickable playback
- ✅ AI-powered text structuring
- ✅ Multiple export formats
- ✅ Local-first privacy
- ✅ Beautiful 8-bit design
- ✅ Free to use (with your API key)
- ✅ Open source & customizable

## 🐛 Troubleshooting

### Common Issues

**"API: Not Connected"**
- Check your OpenAI API key is correct
- Ensure your API key has credits
- Verify internet connection

**Recording doesn't work**
- Allow microphone permissions
- Check browser supports Web Audio API
- Try refreshing the page

**Large files fail**
- OpenAI has 25MB limit
- Try compressing audio
- Use shorter recordings

**Transcription is inaccurate**
- Add custom prompt with context
- Try different model (GPT-4o)
- Ensure clear audio quality

### Browser Compatibility
- ✅ Chrome 66+
- ✅ Firefox 60+
- ✅ Safari 12+
- ✅ Edge 79+

## 📄 License

MIT License - feel free to use, modify, and distribute.

## 🤝 Contributing

This is a personal project, but suggestions and improvements are welcome!

---

**Made with ❤️ for better transcription experiences**

*Show your wife how cool AI can be! 🚀*