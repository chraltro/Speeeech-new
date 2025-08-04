// Configuration for Speeeech App
// This file can be used to configure the app for different environments

const CONFIG = {
    // Environment: 'local' or 'cloud'
    environment: 'local',
    
    // API Configuration
    api: {
        // OpenAI API settings
        openai: {
            baseUrl: 'https://api.openai.com/v1',
            models: {
                transcription: ['gpt-4o-transcribe', 'gpt-4o-mini-transcribe', 'whisper-1'],
                chat: 'gpt-4',
                fallbackChat: 'gpt-3.5-turbo'
            },
            maxFileSize: 25 * 1024 * 1024, // 25MB
            supportedFormats: ['mp3', 'mp4', 'mpeg', 'mpga', 'm4a', 'wav', 'webm']
        }
    },
    
    // Local storage settings
    storage: {
        maxTranscriptions: 50,
        keys: {
            settings: 'speeeech-settings',
            transcriptions: 'speeeech-transcriptions',
            apiKey: 'speeeech-api-key'
        }
    },
    
    // Export settings
    export: {
        formats: ['txt', 'json', 'srt', 'vtt', 'docx', 'pdf'],
        srtWordsPerSubtitle: 10
    },
    
    // Recording settings
    recording: {
        mimeTypes: ['audio/webm', 'audio/mp4', 'audio/wav'],
        constraints: {
            audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
                sampleRate: 44100
            }
        }
    },
    
    // UI settings
    ui: {
        theme: 'blue-orange-8bit',
        animations: true,
        statusTimeout: 5000
    },
    
    // Cloud deployment configuration (for future use)
    cloud: {
        backend: {
            url: process.env.BACKEND_URL || 'https://api.speeeech.app',
            endpoints: {
                transcribe: '/api/transcribe',
                structure: '/api/structure',
                export: '/api/export'
            }
        },
        auth: {
            enabled: false,
            provider: 'auth0', // or 'firebase', 'supabase', etc.
            redirectUri: process.env.AUTH_REDIRECT_URI
        },
        storage: {
            provider: 'supabase', // or 'firebase', 'aws-s3', etc.
            bucket: process.env.STORAGE_BUCKET
        },
        analytics: {
            enabled: false,
            provider: 'google-analytics',
            trackingId: process.env.GA_TRACKING_ID
        }
    },
    
    // Feature flags
    features: {
        recording: true,
        fileUpload: true,
        wordLevelPlayback: true,
        aiStructuring: true,
        multipleExports: true,
        languageDetection: true,
        localStorage: true,
        cloudSync: false // Will be enabled for cloud version
    }
};

// Export configuration for use in the app
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CONFIG;
} else if (typeof window !== 'undefined') {
    window.CONFIG = CONFIG;
}