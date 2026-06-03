// src/App.tsx
import { useState, useEffect } from 'react';
import { SettingsModal } from './components/SettingsModal';
import { HistorySidebar, type HistoryItem } from './components/HistorySidebar';
import { AudioRecorder } from './components/AudioRecorder';
import { FileUploader } from './components/FileUploader';
import { PresetSelector } from './components/PresetSelector';
import { ResultView } from './components/ResultView';
import { transcribeAudio, formatTranscript, hasApiKey, PRESETS } from './services/openai';

function App() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  
  const [selectedPresetId, setSelectedPresetId] = useState<string>('notes');
  const [customPrompt, setCustomPrompt] = useState<string>('');
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStep, setProcessingStep] = useState('');
  
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Load history from localStorage on mount
  useEffect(() => {
    const storedHistory = localStorage.getItem('transcription_history');
    if (storedHistory) {
      try {
        setHistory(JSON.parse(storedHistory));
      } catch (e) {
        console.error('Fehler beim Laden des Verlaufs:', e);
      }
    }
  }, []);

  // Show warning if API key is not configured on load
  useEffect(() => {
    if (!hasApiKey()) {
      showNotification('Kein API Key gefunden! Bitte öffne die Einstellungen.', 'error');
    }
  }, []);

  const showNotification = (message: string, type: 'success' | 'error') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  const handleSaveHistory = (newHistory: HistoryItem[]) => {
    setHistory(newHistory);
    localStorage.setItem('transcription_history', JSON.stringify(newHistory));
  };

  const handleRecordingComplete = (blob: Blob) => {
    setSelectedFile(null);
    // Auto-transcribe once recording completes
    processAudio(blob, null);
  };

  const handleFileSelect = (file: File | null) => {
    setSelectedFile(file);
  };

  const handleSaveEdits = (newFormatted: string, newRaw: string) => {
    if (!selectedItemId) return;
    
    const updatedHistory = history.map(item => {
      if (item.id === selectedItemId) {
        // Recalculate title if header changed
        let title = item.title;
        const titleMatch = newFormatted.match(/^#\s+(.*)/m);
        if (titleMatch && titleMatch[1]) {
          title = titleMatch[1].trim();
        }
        
        return {
          ...item,
          formattedOutput: newFormatted,
          rawTranscript: newRaw,
          title
        };
      }
      return item;
    });

    handleSaveHistory(updatedHistory);
    showNotification('Änderungen gespeichert.', 'success');
  };

  const handleDeleteItem = (id: string) => {
    const updated = history.filter(item => item.id !== id);
    handleSaveHistory(updated);
    if (selectedItemId === id) {
      setSelectedItemId(null);
    }
    showNotification('Notiz gelöscht.', 'success');
  };

  const handleNewNote = () => {
    setSelectedItemId(null);
    setSelectedFile(null);
  };

  const getPresetPrompt = (presetId: string): string => {
    if (presetId === 'custom') {
      return customPrompt;
    }
    const preset = PRESETS.find(p => p.id === presetId);
    return preset ? preset.systemPrompt : '';
  };

  const getPresetName = (presetId: string): string => {
    if (presetId === 'custom') {
      return 'Eigene Vorgabe';
    }
    const preset = PRESETS.find(p => p.id === presetId);
    return preset ? preset.name : 'Roh-Transkript';
  };

  const processAudio = async (blob: Blob | null, file: File | null) => {
    const activeAudio = blob || file;
    if (!activeAudio) {
      showNotification('Bitte nimm zuerst etwas auf oder lade eine Audiodatei hoch.', 'error');
      return;
    }

    if (!hasApiKey()) {
      setIsSettingsOpen(true);
      showNotification('Bitte konfiguriere zuerst deinen OpenAI API-Schlüssel.', 'error');
      return;
    }

    setIsProcessing(true);
    setProcessingStep('Transkribiere Audio mit Whisper-1...');

    try {
      // 1. Transcribe audio
      const languageSetting = localStorage.getItem('openai_language') || undefined;
      const rawText = await transcribeAudio(activeAudio, languageSetting);
      
      let formattedText = rawText;
      const presetName = getPresetName(selectedPresetId);
      
      // 2. Format if a formatting preset is chosen
      if (selectedPresetId !== 'raw') {
        setProcessingStep('Strukturiere Text mit GPT...');
        const prompt = getPresetPrompt(selectedPresetId);
        const gptModel = localStorage.getItem('openai_model') || 'gpt-4o-mini';
        formattedText = await formatTranscript(rawText, prompt, gptModel);
      }

      // 3. Create Title
      let title = `Aufnahme vom ${new Date().toLocaleDateString('de-DE')}`;
      const titleMatch = formattedText.match(/^#\s+(.*)/m);
      if (titleMatch && titleMatch[1]) {
        title = titleMatch[1].trim();
      } else {
        const words = rawText.split(' ').slice(0, 4).join(' ');
        if (words) {
          title = words + '...';
        }
      }

      // 4. Save to History
      const newItem: HistoryItem = {
        id: Date.now().toString(),
        title: title,
        date: new Date().toISOString(),
        rawTranscript: rawText,
        formattedOutput: formattedText,
        presetName: presetName
      };

      const newHistory = [newItem, ...history];
      handleSaveHistory(newHistory);
      setSelectedItemId(newItem.id);
      
      // Reset inputs
      setSelectedFile(null);

      showNotification('Transkription erfolgreich abgeschlossen!', 'success');
    } catch (error: any) {
      console.error('Fehler bei der Verarbeitung:', error);
      showNotification(error.message || 'Ein unbekannter Fehler ist aufgetreten.', 'error');
    } finally {
      setIsProcessing(false);
      setProcessingStep('');
    }
  };

  const handleApplyPreset = async () => {
    const currentItem = history.find(item => item.id === selectedItemId);
    if (!currentItem) return;

    if (!hasApiKey()) {
      setIsSettingsOpen(true);
      showNotification('Bitte konfiguriere zuerst deinen OpenAI API-Schlüssel.', 'error');
      return;
    }

    setIsProcessing(true);
    setProcessingStep('Strukturiere Text neu mit GPT...');

    try {
      let formattedText = currentItem.rawTranscript;
      const presetName = getPresetName(selectedPresetId);

      if (selectedPresetId !== 'raw') {
        const prompt = getPresetPrompt(selectedPresetId);
        const gptModel = localStorage.getItem('openai_model') || 'gpt-4o-mini';
        formattedText = await formatTranscript(currentItem.rawTranscript, prompt, gptModel);
      }

      // Update Title if necessary
      let title = currentItem.title;
      const titleMatch = formattedText.match(/^#\s+(.*)/m);
      if (titleMatch && titleMatch[1]) {
        title = titleMatch[1].trim();
      }

      const updatedHistory = history.map(item => {
        if (item.id === selectedItemId) {
          return {
            ...item,
            formattedOutput: formattedText,
            presetName: presetName,
            title: title
          };
        }
        return item;
      });

      handleSaveHistory(updatedHistory);
      showNotification('Neue Formatierung erfolgreich angewendet!', 'success');
    } catch (error: any) {
      console.error('Fehler beim Formatieren:', error);
      showNotification(error.message || 'Formatierung fehlgeschlagen.', 'error');
    } finally {
      setIsProcessing(false);
      setProcessingStep('');
    }
  };

  const selectedItem = history.find(item => item.id === selectedItemId) || null;

  return (
    <div className="app-container">
      {/* Sidebar for navigation history */}
      <HistorySidebar
        items={history}
        selectedItemId={selectedItemId}
        onSelectItem={(id) => {
          setSelectedItemId(id);
          setIsSidebarOpen(false);
        }}
        onDeleteItem={handleDeleteItem}
        onNewNote={handleNewNote}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <main className="main-content">
        <header className="main-header">
          <div className="logo-section">
            <h1>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#8b5cf6' }}>
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path>
                <path d="M19 10v1a7 7 0 0 1-14 0v-1"></path>
                <line x1="12" x2="12" y1="19" y2="22"></line>
              </svg>
              Memo-Rec
            </h1>
            <p>Meeting- und Sprachnotizen einfach aufnehmen, transkribieren und strukturieren.</p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button
              type="button"
              className="btn btn-secondary btn-icon-only sidebar-toggle-btn"
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              aria-label="Menü einblenden"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" x2="21" y1="12" y2="12"></line>
                <line x1="3" x2="21" y1="6" y2="6"></line>
                <line x1="3" x2="21" y1="18" y2="18"></line>
              </svg>
            </button>
            
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="btn btn-secondary"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3"></circle>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
              </svg>
              Einstellungen
            </button>
          </div>
        </header>

        {isProcessing ? (
          <div className="section-card glass processing-overlay">
            <div className="spinner"></div>
            <div className="processing-text">{processingStep}</div>
            <div className="processing-subtext">Deine Audioaufnahme wird sicher an OpenAI übermittelt und verarbeitet.<br/>Dies kann je nach Länge einige Sekunden dauern.</div>
          </div>
        ) : (
          <div className="dashboard-grid">
            {/* Input Panel (visible when creating new note) */}
            {!selectedItem ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                <section className="section-card glass">
                  <h2 className="section-title">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                      <line x1="8" x2="16" y1="21" y2="21"></line>
                      <line x1="12" x2="12" y1="17" y2="21"></line>
                    </svg>
                    Schritt 1: Aufnahme oder Upload
                  </h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    <AudioRecorder
                      onRecordingComplete={handleRecordingComplete}
                      isProcessing={isProcessing}
                    />
                    
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', width: '100%' }}>
                      <hr style={{ flex: 1, border: 'none', borderTop: '1px solid var(--border-color)' }} />
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>ODER</span>
                      <hr style={{ flex: 1, border: 'none', borderTop: '1px solid var(--border-color)' }} />
                    </div>

                    <FileUploader
                      onFileSelect={handleFileSelect}
                      selectedFile={selectedFile}
                      isProcessing={isProcessing}
                    />
                  </div>
                </section>
                
                {selectedFile && (
                  <section className="section-card glass" style={{ animation: 'fade-in 0.3s ease' }}>
                    <h2 className="section-title">
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polygon points="5 3 19 12 5 21 5 3"></polygon>
                      </svg>
                      Transkription starten
                    </h2>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ width: '100%' }}
                      onClick={() => processAudio(null, selectedFile)}
                    >
                      Datei hochladen und transkribieren
                    </button>
                  </section>
                )}
              </div>
            ) : (
              /* Loaded Result View */
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                <section className="section-card glass">
                  <ResultView
                    rawTranscript={selectedItem.rawTranscript}
                    formattedOutput={selectedItem.formattedOutput}
                    presetName={selectedItem.presetName}
                    onSaveEdits={handleSaveEdits}
                  />
                </section>
              </div>
            )}

            {/* Config & Preset Selection Panel */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              <section className="section-card glass">
                <h2 className="section-title">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path>
                    <line x1="4" x2="4" y1="22" y2="15"></line>
                  </svg>
                  {selectedItem ? 'Formatierung ändern' : 'Schritt 2: Ausgabe-Format (Presets)'}
                </h2>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  <PresetSelector
                    selectedPresetId={selectedPresetId}
                    onPresetSelect={setSelectedPresetId}
                    customPrompt={customPrompt}
                    onCustomPromptChange={setCustomPrompt}
                  />

                  {selectedItem && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ width: '100%', marginTop: '0.5rem' }}
                      onClick={handleApplyPreset}
                    >
                      Ausgewähltes Format auf dieses Transkript anwenden
                    </button>
                  )}
                </div>
              </section>
            </div>
          </div>
        )}
      </main>

      {/* Global Notification Banner */}
      {notification && (
        <div className={`notification notification-${notification.type}`}>
          {notification.type === 'success' ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" x2="12" y1="8" y2="12"></line>
              <line x1="12" x2="12.01" y1="16" y2="16"></line>
            </svg>
          )}
          {notification.message}
        </div>
      )}

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSave={() => showNotification('Einstellungen gespeichert.', 'success')}
      />
    </div>
  );
}

export default App;
