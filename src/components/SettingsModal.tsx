// src/components/SettingsModal.tsx
import React, { useState, useEffect } from 'react';


interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, onSave }) => {
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('gpt-4o-mini');
  const [language, setLanguage] = useState('');
  const [isSaved, setIsSaved] = useState(false);

  // Check if env key is available
  // @ts-ignore
  const hasEnvKey = !!process.env.OPENAI_API_KEY;

  useEffect(() => {
    if (isOpen) {
      const storedKey = localStorage.getItem('openai_api_key') || '';
      const storedModel = localStorage.getItem('openai_model') || 'gpt-4o-mini';
      const storedLanguage = localStorage.getItem('openai_language') || '';
      
      setApiKey(storedKey);
      setModel(storedModel);
      setLanguage(storedLanguage);
      setIsSaved(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (apiKey.trim() === '') {
      localStorage.removeItem('openai_api_key');
    } else {
      localStorage.setItem('openai_api_key', apiKey.trim());
    }
    localStorage.setItem('openai_model', model);
    localStorage.setItem('openai_language', language);
    
    setIsSaved(true);
    setTimeout(() => {
      onSave();
      onClose();
    }, 800);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content glass">
        <button className="modal-close-btn" onClick={onClose} aria-label="Schließen">
          &times;
        </button>
        
        <h2 className="section-title" style={{ marginBottom: '1.5rem' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3"></circle>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
          </svg>
          Einstellungen
        </h2>

        <form onSubmit={handleSave}>
          <div className="form-group">
            <label className="form-label" htmlFor="api-key">OpenAI API Key (Überschreiben)</label>
            <input
              id="api-key"
              type="password"
              className="form-input"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={hasEnvKey ? 'Wird aus .env geladen (Aktiv)' : 'sk-................................'}
            />
            <span className="form-helper">
              {hasEnvKey 
                ? 'Standardmäßig wird der Key aus deiner .env-Datei geladen. Du kannst hier einen anderen Key eingeben, um diesen zu überschreiben.' 
                : 'Trage deinen OpenAI API Key ein. Er wird nur lokal in deinem Browser gespeichert.'}
            </span>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="model-select">GPT-Modell für Formatierung</label>
            <select
              id="model-select"
              className="form-select"
              value={model}
              onChange={(e) => setModel(e.target.value)}
            >
              <option value="gpt-4o-mini">gpt-4o-mini (Schnell & kostengünstig - Empfohlen)</option>
              <option value="gpt-4o">gpt-4o (Sehr hohe Präzision)</option>
            </select>
            <span className="form-helper">
              Dieses Modell wird verwendet, um das Roh-Transkript gemäß deines gewählten Presets zu formatieren.
            </span>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="language-select">Sprache der Audioaufnahme (Whisper)</label>
            <select
              id="language-select"
              className="form-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              <option value="">Automatisch erkennen (Standard)</option>
              <option value="de">Deutsch (de)</option>
              <option value="en">Englisch (en)</option>
              <option value="es">Spanisch (es)</option>
              <option value="fr">Französisch (fr)</option>
              <option value="it">Italienisch (it)</option>
            </select>
            <span className="form-helper">
              Wenn du die Sprache festlegst, kann Whisper das Gesprochene schneller und mit höherer Genauigkeit transkribieren.
            </span>
          </div>

          <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Abbrechen
            </button>
            <button type="submit" className="btn btn-primary" style={{ minWidth: '120px' }}>
              {isSaved ? 'Gespeichert! ✓' : 'Speichern'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
