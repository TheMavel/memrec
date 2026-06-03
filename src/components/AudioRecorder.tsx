// src/components/AudioRecorder.tsx
import React, { useState, useRef, useEffect } from 'react';

interface AudioRecorderProps {
  onRecordingComplete: (blob: Blob) => void;
  isProcessing: boolean;
}

export const AudioRecorder: React.FC<AudioRecorderProps> = ({ onRecordingComplete, isProcessing }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [visualizerData, setVisualizerData] = useState<number[]>(Array(16).fill(6));
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<number | null>(null);
  
  // Web Audio API refs for visualizer
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Clean up timer and animation on unmount
  useEffect(() => {
    return () => {
      stopTimer();
      stopVisualizer();
    };
  }, []);

  const startTimer = () => {
    setRecordingTime(0);
    timerIntervalRef.current = window.setInterval(() => {
      setRecordingTime((prevTime) => prevTime + 1);
    }, 1000);
  };

  const stopTimer = () => {
    if (timerIntervalRef.current !== null) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  };

  const startVisualizer = (stream: MediaStream) => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const audioContext = new AudioContextClass();
      const analyser = audioContext.createAnalyser();
      const source = audioContext.createMediaStreamSource(stream);
      
      source.connect(analyser);
      analyser.fftSize = 64; // Small fft size for fewer bars
      
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      
      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      
      const updateVisualizer = () => {
        if (!analyserRef.current) return;
        
        analyserRef.current.getByteFrequencyData(dataArray);
        
        // Take a subset of frequencies (e.g. 16 bars) and normalize them
        const barsCount = 16;
        const step = Math.floor(bufferLength / barsCount) || 1;
        const newVisualizerData = [];
        
        for (let i = 0; i < barsCount; i++) {
          const val = dataArray[i * step] || 0;
          // Map 0-255 to min-max height in pixels (6px to 38px)
          const height = 6 + (val / 255) * 32;
          newVisualizerData.push(height);
        }
        
        setVisualizerData(newVisualizerData);
        animationFrameRef.current = requestAnimationFrame(updateVisualizer);
      };
      
      updateVisualizer();
    } catch (e) {
      console.error("Fehler beim Starten des AudioVisualizers:", e);
      // Fallback: static mock animation using interval
      animationFrameRef.current = window.setInterval(() => {
        setVisualizerData(Array.from({ length: 16 }, () => 6 + Math.random() * 32));
      }, 100) as any;
    }
  };

  const stopVisualizer = () => {
    if (animationFrameRef.current !== null) {
      if (typeof animationFrameRef.current === 'number') {
        cancelAnimationFrame(animationFrameRef.current);
      } else {
        clearInterval(animationFrameRef.current as any);
      }
      animationFrameRef.current = null;
    }
    
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
    }
    
    audioContextRef.current = null;
    analyserRef.current = null;
    setVisualizerData(Array(16).fill(6));
  };

  const startRecording = async () => {
    audioChunksRef.current = [];
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      // Determine best MIME type supported
      let mimeType = 'audio/webm';
      if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
        mimeType = 'audio/webm;codecs=opus';
      } else if (MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')) {
        mimeType = 'audio/ogg;codecs=opus';
      } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
        mimeType = 'audio/mp4';
      }
      
      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };
      
      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        onRecordingComplete(audioBlob);
        
        // Stop all track streams to release microphone
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
          streamRef.current = null;
        }
      };
      
      // Start recording and slice chunks every 1s
      mediaRecorder.start(1000);
      setIsRecording(true);
      startTimer();
      startVisualizer(stream);
      
    } catch (err) {
      console.error('Fehler beim Zugriff auf das Mikrofon:', err);
      alert('Konnte nicht auf dein Mikrofon zugreifen. Bitte überprüfe die Berechtigungen deines Browsers.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      stopTimer();
      stopVisualizer();
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="recorder-container">
      <div className="record-btn-wrapper">
        <button
          type="button"
          onClick={toggleRecording}
          disabled={isProcessing}
          className={`record-btn ${isRecording ? 'recording' : ''}`}
          aria-label={isRecording ? 'Aufnahme stoppen' : 'Aufnahme starten'}
        >
          {isRecording ? (
            <svg width="36" height="36" viewBox="0 0 24 24" fill="currentColor">
              <rect x="4" y="4" width="16" height="16" rx="2"></rect>
            </svg>
          ) : (
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path>
              <path d="M19 10v1a7 7 0 0 1-14 0v-1"></path>
              <line x1="12" x2="12" y1="19" y2="22"></line>
            </svg>
          )}
        </button>
      </div>

      <div className="record-timer">
        {formatTime(recordingTime)}
      </div>
      
      <div className="record-status">
        {isRecording ? 'Sprachnotiz wird aufgenommen...' : 'Klicke auf das Mikrofon zum Aufnehmen'}
      </div>

      <div className="visualizer-container">
        {visualizerData.map((height, i) => (
          <div
            key={i}
            className={`visualizer-bar ${isRecording ? 'active' : ''}`}
            style={{ 
              height: `${height}px`,
              animationDelay: `${i * 0.05}s`
            }}
          />
        ))}
      </div>
    </div>
  );
};
