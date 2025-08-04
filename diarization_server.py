#!/usr/bin/env python3
"""
Whisper + Audio Characteristics Speaker Diarization Service
Free local implementation using voice characteristics analysis
"""

import os
import torch
import numpy as np
from flask import Flask, request, jsonify
from flask_cors import CORS
from transformers import pipeline
import librosa
import soundfile as sf
import tempfile
import json
from typing import Dict, List, Any
import logging
from scipy.signal import find_peaks
from sklearn.cluster import DBSCAN
from sklearn.preprocessing import StandardScaler

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)

class WhisperAudioDiarizer:
    def __init__(self):
        """Initialize Whisper + Audio Characteristics diarization pipeline"""
        self.device = self._get_optimal_device()
        logger.info(f"Using device: {self.device}")
        
        # Initialize Whisper
        self.whisper_model = "openai/whisper-large-v3"  # Free model
        self.transcriber = None
        
        self._load_models()
    
    def _get_optimal_device(self) -> str:
        """Detect best available compute device"""
        if torch.cuda.is_available():
            return "cuda"
        elif torch.backends.mps.is_available():  # Apple Silicon
            return "mps"
        else:
            return "cpu"
    
    def _load_models(self):
        """Load Whisper model"""
        try:
            # Load Whisper transcription pipeline
            logger.info("Loading Whisper model...")
            self.transcriber = pipeline(
                "automatic-speech-recognition",
                model=self.whisper_model,
                device=self.device,
                torch_dtype=torch.float16 if self.device != "cpu" else torch.float32,
                chunk_length_s=30,  # Process in 30-second chunks
                return_timestamps=True
            )
            logger.info("✅ Whisper model loaded successfully")
                
        except Exception as e:
            logger.error(f"Error loading models: {e}")
            raise
    
    def transcribe_and_diarize(self, audio_path: str) -> Dict[str, Any]:
        """Main function to transcribe and diarize audio using audio characteristics"""
        try:
            # Step 1: Load and analyze audio
            logger.info("Loading audio for analysis...")
            audio, sr = librosa.load(audio_path, sr=16000)
            
            # Step 2: Transcribe with Whisper
            logger.info("Transcribing audio with Whisper...")
            transcription = self.transcriber(audio_path)
            
            # Step 3: Perform audio-based speaker diarization
            logger.info("Analyzing audio characteristics for speaker detection...")
            speakers_timeline = self._detect_speakers_by_audio_characteristics(audio, sr)
            
            # Step 4: Align transcription with detected speakers
            aligned_transcription = self._align_transcription_with_speakers(
                transcription, speakers_timeline
            )
            
            return {
                "success": True,
                "transcription": aligned_transcription,
                "speakers": list(set([seg.get("speaker", "Unknown") for seg in aligned_transcription["segments"]])),
                "language": transcription.get("language", "unknown")
            }
            
        except Exception as e:
            logger.error(f"Error in transcription/diarization: {e}")
            return {
                "success": False,
                "error": str(e)
            }
    
    def _detect_speakers_by_audio_characteristics(self, audio: np.ndarray, sr: int) -> List[Dict]:
        """Detect speakers using audio characteristics analysis"""
        # Segment audio into analysis windows (2-second chunks)
        segment_length = 2 * sr  # 2 seconds
        segments = []
        features = []
        
        for i in range(0, len(audio) - segment_length, segment_length // 2):  # 50% overlap
            segment = audio[i:i + segment_length]
            if len(segment) < segment_length:
                continue
                
            # Extract features for this segment
            segment_features = self._extract_audio_features(segment, sr)
            if segment_features is not None:
                features.append(segment_features)
                segments.append({
                    "start": i / sr,
                    "end": (i + segment_length) / sr,
                    "audio": segment
                })
        
        if not features:
            return []  # No valid segments found
        
        # Cluster segments by audio characteristics
        features_array = np.array(features)
        scaler = StandardScaler()
        features_scaled = scaler.fit_transform(features_array)
        
        # Use DBSCAN clustering to group similar voice characteristics
        clustering = DBSCAN(eps=0.5, min_samples=2).fit(features_scaled)
        labels = clustering.labels_
        
        # Convert clusters to speaker timeline
        timeline = []
        for i, (segment, label) in enumerate(zip(segments, labels)):
            speaker_id = max(1, label + 1) if label >= 0 else 1  # -1 means noise, assign to Speaker 1
            timeline.append({
                "start": segment["start"],
                "end": segment["end"],
                "speaker": f"Speaker {speaker_id}"
            })
        
        # Merge consecutive segments from same speaker
        return self._merge_consecutive_speaker_segments(timeline)
    
    def _extract_audio_features(self, segment: np.ndarray, sr: int) -> np.ndarray:
        """Extract audio characteristics for speaker identification"""
        try:
            # Remove silence
            if np.max(np.abs(segment)) < 0.01:  # Very quiet segment
                return None
            
            features = []
            
            # 1. Pitch (fundamental frequency)
            f0 = librosa.yin(segment, fmin=50, fmax=500, sr=sr)
            f0_clean = f0[f0 > 0]  # Remove unvoiced frames
            if len(f0_clean) > 0:
                features.extend([
                    np.mean(f0_clean),
                    np.std(f0_clean),
                    np.median(f0_clean)
                ])
            else:
                features.extend([0, 0, 0])
            
            # 2. Spectral features
            stft = librosa.stft(segment)
            magnitude = np.abs(stft)
            
            # Spectral centroid (brightness)
            spectral_centroids = librosa.feature.spectral_centroid(S=magnitude, sr=sr)[0]
            features.append(np.mean(spectral_centroids))
            
            # Spectral rolloff
            spectral_rolloff = librosa.feature.spectral_rolloff(S=magnitude, sr=sr)[0]
            features.append(np.mean(spectral_rolloff))
            
            # Zero crossing rate (voice texture)
            zcr = librosa.feature.zero_crossing_rate(segment)[0]
            features.append(np.mean(zcr))
            
            # 3. Formant approximation using MFCCs
            mfccs = librosa.feature.mfcc(y=segment, sr=sr, n_mfcc=4)
            features.extend(np.mean(mfccs, axis=1))  # First 4 MFCCs approximate formants
            
            # 4. Energy/RMS
            rms = librosa.feature.rms(y=segment)[0]
            features.append(np.mean(rms))
            
            return np.array(features)
            
        except Exception as e:
            logger.warning(f"Error extracting features: {e}")
            return None
    
    def _merge_consecutive_speaker_segments(self, timeline: List[Dict]) -> List[Dict]:
        """Merge consecutive segments from the same speaker"""
        if not timeline:
            return []
        
        merged = [timeline[0]]
        
        for segment in timeline[1:]:
            last_segment = merged[-1]
            
            # If same speaker and segments are close in time (within 1 second)
            if (segment["speaker"] == last_segment["speaker"] and 
                segment["start"] - last_segment["end"] <= 1.0):
                # Merge segments
                last_segment["end"] = segment["end"]
            else:
                merged.append(segment)
        
        return merged
    
    def _align_transcription_with_speakers(self, transcription: Dict, speaker_timeline: List[Dict]) -> Dict:
        """Align Whisper transcription with audio-based speaker timeline"""
        if not speaker_timeline:
            # No diarization available, create single speaker segments
            segments = []
            for chunk in transcription.get("chunks", []):
                segments.append({
                    "start": chunk["timestamp"][0] if chunk["timestamp"][0] else 0,
                    "end": chunk["timestamp"][1] if chunk["timestamp"][1] else 0,
                    "text": chunk["text"],
                    "speaker": "Speaker 1"
                })
            return {
                "text": transcription["text"],
                "segments": segments
            }
        
        # Align transcription chunks with speaker segments
        aligned_segments = []
        transcription_chunks = transcription.get("chunks", [])
        
        for chunk in transcription_chunks:
            chunk_start = chunk["timestamp"][0] if chunk["timestamp"][0] else 0
            chunk_end = chunk["timestamp"][1] if chunk["timestamp"][1] else chunk_start + 1
            chunk_text = chunk["text"].strip()
            
            # Find overlapping speaker segment
            best_speaker = "Speaker 1"  # Default
            max_overlap = 0
            
            for speaker_seg in speaker_timeline:
                # Calculate overlap between transcription chunk and speaker segment
                overlap_start = max(chunk_start, speaker_seg["start"])
                overlap_end = min(chunk_end, speaker_seg["end"])
                overlap_duration = max(0, overlap_end - overlap_start)
                
                if overlap_duration > max_overlap:
                    max_overlap = overlap_duration
                    best_speaker = speaker_seg["speaker"]
            
            aligned_segments.append({
                "start": chunk_start,
                "end": chunk_end,
                "text": chunk_text,
                "speaker": best_speaker
            })
        
        return {
            "text": transcription["text"],
            "segments": aligned_segments
        }

# Global diarizer instance
diarizer = None

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({"status": "healthy", "models_loaded": diarizer is not None})

@app.route('/transcribe', methods=['POST'])
def transcribe_audio():
    """Transcribe and diarize uploaded audio file"""
    try:
        if 'audio' not in request.files:
            return jsonify({"error": "No audio file provided"}), 400
        
        audio_file = request.files['audio']
        if audio_file.filename == '':
            return jsonify({"error": "No file selected"}), 400
        
        # Save uploaded file temporarily
        with tempfile.NamedTemporaryFile(delete=False, suffix='.wav') as temp_file:
            audio_file.save(temp_file.name)
            
            # Process with diarizer
            result = diarizer.transcribe_and_diarize(temp_file.name)
            
            # Clean up temp file
            os.unlink(temp_file.name)
            
            return jsonify(result)
    
    except Exception as e:
        logger.error(f"Error in transcribe endpoint: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/speakers', methods=['GET'])
def get_supported_languages():
    """Get information about the service"""
    return jsonify({
        "service": "Whisper + Pyannote Diarization",
        "whisper_model": "openai/whisper-large-v3",
        "diarization_model": "pyannote/speaker-diarization-3.1",
        "max_speakers": "auto-detect",
        "supported_formats": ["wav", "mp3", "m4a", "flac"]
    })

def initialize_service():
    """Initialize the diarization service"""
    global diarizer
    
    # Check for Hugging Face token
    hf_token = os.getenv('HUGGING_FACE_TOKEN')
    if not hf_token:
        print("\n" + "="*60)
        print("⚠️  HUGGING FACE TOKEN REQUIRED")
        print("="*60)
        print("To use speaker diarization, you need a free Hugging Face token:")
        print("1. Go to https://huggingface.co/settings/tokens")
        print("2. Create a new token")
        print("3. Set environment variable: HUGGING_FACE_TOKEN=your_token")
        print("4. Accept the license for pyannote/speaker-diarization-3.1")
        print("="*60)
        
        # Ask user for token
        token_input = input("Enter your Hugging Face token (or press Enter to skip diarization): ").strip()
        if token_input:
            os.environ['HUGGING_FACE_TOKEN'] = token_input
            hf_token = token_input
    
    try:
        logger.info("Initializing Whisper + Pyannote diarization service...")
        diarizer = WhisperPyannoteDiarizer(hf_token)
        logger.info("✅ Service initialized successfully!")
        return True
    except Exception as e:
        logger.error(f"❌ Failed to initialize service: {e}")
        return False

if __name__ == '__main__':
    print("\n🎵 Speeeech Diarization Server")
    print("=" * 40)
    
    if initialize_service():
        print(f"🚀 Starting server on http://localhost:5000")
        print("📡 Endpoints:")
        print("   POST /transcribe - Upload audio for diarization")
        print("   GET /health - Health check")
        print("   GET /speakers - Service info")
        print("\n💡 Make sure to set your HUGGING_FACE_TOKEN environment variable!")
        
        app.run(host='0.0.0.0', port=5000, debug=True)
    else:
        print("❌ Failed to start service. Check your setup and try again.")