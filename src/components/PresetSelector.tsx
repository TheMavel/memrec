// src/components/PresetSelector.tsx
import React, { useState } from 'react';
import { PRESETS } from '../services/openai';

interface PresetSelectorProps {
  selectedPresetId: string;
  onPresetSelect: (presetId: string) => void;
  customPrompt: string;
  onCustomPromptChange: (prompt: string) => void;
}

export const PresetSelector: React.FC<PresetSelectorProps> = ({
  selectedPresetId,
  onPresetSelect,
  customPrompt,
  onCustomPromptChange
}) => {
  const [showCustomPromptInput, setShowCustomPromptInput] = useState(selectedPresetId === 'custom');

  const getPresetIcon = (iconName: string) => {
    switch (iconName) {
      case 'raw':
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
            <line x1="8" x2="16" y1="13" y2="13"></line>
            <line x1="8" x2="16" y1="17" y2="17"></line>
          </svg>
        );
      case 'notes':
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 20h9"></path>
            <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"></path>
          </svg>
        );
      case 'protocol':
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
            <rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>
            <path d="M9 14h6"></path>
            <path d="M9 18h6"></path>
            <path d="M12 10h.01"></path>
          </svg>
        );
      case 'todos':
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 11 12 14 22 4"></polyline>
            <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
          </svg>
        );
      case 'summary':
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" x2="12" y1="16" y2="12"></line>
            <line x1="12" x2="12" y1="8" y2="8"></line>
          </svg>
        );
      case 'email':
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="4" width="20" height="16" rx="2"></rect>
            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path>
          </svg>
        );
      default:
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m12 3-1.912 5.813a2 2 0 0 1-1.9 1.38H2l4.89 3.54a2 2 0 0 1 .72 2.22L5.7 21 12 17.25 18.3 21l-1.91-6.047a2 2 0 0 1 .72-2.22L22 10.193h-6.088a2 2 0 0 1-1.9-1.38L12 3Z"></path>
          </svg>
        );
    }
  };

  const handleCardSelect = (presetId: string) => {
    onPresetSelect(presetId);
    setShowCustomPromptInput(presetId === 'custom');
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="presets-grid">
        {PRESETS.map((preset) => (
          <div
            key={preset.id}
            className={`preset-card glass ${selectedPresetId === preset.id ? 'active' : ''}`}
            onClick={() => handleCardSelect(preset.id)}
          >
            <div className="preset-card-icon">
              {getPresetIcon(preset.icon)}
            </div>
            <div className="preset-card-name">{preset.name}</div>
            <div className="preset-card-desc">{preset.description}</div>
          </div>
        ))}
        
        {/* Custom Preset Card */}
        <div
          className={`preset-card glass ${selectedPresetId === 'custom' ? 'active' : ''}`}
          onClick={() => handleCardSelect('custom')}
        >
          <div className="preset-card-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9"></path>
              <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"></path>
            </svg>
          </div>
          <div className="preset-card-name">Eigene Vorgabe</div>
          <div className="preset-card-desc">Gib deine ganz eigene Anweisung an die KI ein, um das Transkript zu strukturieren.</div>
        </div>
      </div>

      {showCustomPromptInput && (
        <div className="form-group" style={{ animation: 'fade-in 0.3s ease' }}>
          <label className="form-label" htmlFor="custom-prompt">Eigene Formatierungs-Anweisung</label>
          <textarea
            id="custom-prompt"
            className="form-input preset-prompt-textarea"
            placeholder="Beispiel: Übersetze den folgenden Text ins Englische und erstelle daraus eine strukturierte Liste mit Argumenten und Gegenargumenten."
            value={customPrompt}
            onChange={(e) => onCustomPromptChange(e.target.value)}
          />
          <span className="form-helper">
            Schreibe hier genau auf, in welcher Struktur, Sprache oder Form die KI dein Transkript ausgeben soll.
          </span>
        </div>
      )}
    </div>
  );
};
