// src/components/ResultView.tsx
import React, { useState, useEffect } from 'react';

interface ResultViewProps {
  rawTranscript: string;
  formattedOutput: string;
  onSaveEdits: (newFormatted: string, newRaw: string) => void;
  presetName: string;
}

export const ResultView: React.FC<ResultViewProps> = ({
  rawTranscript,
  formattedOutput,
  onSaveEdits,
  presetName
}) => {
  const [activeTab, setActiveTab] = useState<'formatted' | 'raw'>('formatted');
  const [isEditing, setIsEditing] = useState(false);
  const [editedFormatted, setEditedFormatted] = useState(formattedOutput);
  const [editedRaw, setEditedRaw] = useState(rawTranscript);
  const [copySuccess, setCopySuccess] = useState(false);

  useEffect(() => {
    setEditedFormatted(formattedOutput);
    setEditedRaw(rawTranscript);
  }, [formattedOutput, rawTranscript]);

  const handleCopy = async () => {
    const textToCopy = activeTab === 'formatted' ? editedFormatted : editedRaw;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (err) {
      console.error('Kopieren fehlgeschlagen:', err);
    }
  };

  const handleDownload = () => {
    const text = activeTab === 'formatted' ? editedFormatted : editedRaw;
    const extension = activeTab === 'formatted' ? 'md' : 'txt';
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    // Create clean filename based on date and preset
    const date = new Date().toISOString().slice(0, 10);
    const safePreset = presetName.toLowerCase().replace(/[^a-z0-9]/g, '_');
    link.href = url;
    link.download = `transkript_${safePreset}_${date}.${extension}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSave = () => {
    onSaveEdits(editedFormatted, editedRaw);
    setIsEditing(false);
  };

  // Helper function to render Markdown to HTML inside the app
  const renderMarkdown = (markdown: string) => {
    if (!markdown) return '<p style="color: var(--text-muted);">Kein Inhalt verfügbar.</p>';
    
    const lines = markdown.split('\n');
    let inList = false;
    const result: string[] = [];
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();
      
      if (!trimmed) {
        if (inList) {
          result.push('</ul>');
          inList = false;
        }
        // Don't output too many empty lines
        if (result[result.length - 1] !== '<br/>') {
          result.push('<br/>');
        }
        continue;
      }
      
      // Inline formatting helper
      const formatInline = (text: string) => {
        return text
          // Bold
          .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
          // Italic
          .replace(/\*(.*?)\*/g, '<em>$1</em>')
          // Inline code
          .replace(/`(.*?)`/g, '<code>$1</code>');
      };

      // Headings
      if (trimmed.startsWith('### ')) {
        if (inList) { result.push('</ul>'); inList = false; }
        result.push(`<h3>${formatInline(trimmed.slice(4))}</h3>`);
      } else if (trimmed.startsWith('## ')) {
        if (inList) { result.push('</ul>'); inList = false; }
        result.push(`<h2>${formatInline(trimmed.slice(3))}</h2>`);
      } else if (trimmed.startsWith('# ')) {
        if (inList) { result.push('</ul>'); inList = false; }
        result.push(`<h1>${formatInline(trimmed.slice(2))}</h1>`);
      }
      // Blockquotes
      else if (trimmed.startsWith('>')) {
        if (inList) { result.push('</ul>'); inList = false; }
        result.push(`<blockquote>${formatInline(trimmed.slice(1).trim())}</blockquote>`);
      }
      // List items
      else if (trimmed.startsWith('- ') || trimmed.startsWith('* ') || trimmed.startsWith('1. ') || trimmed.match(/^-\s*\[[ x]\]/i)) {
        if (!inList) {
          result.push('<ul class="markdown-list" style="margin-left: 1.5rem; margin-bottom: 1rem;">');
          inList = true;
        }
        
        let itemContent = trimmed;
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          itemContent = trimmed.slice(2);
        } else if (trimmed.startsWith('1. ')) {
          itemContent = trimmed.slice(3);
        }
        
        // Checklist item check
        const checklistMatch = itemContent.match(/^\[([ x])\]\s*(.*)/i);
        if (checklistMatch) {
          const isChecked = checklistMatch[1].toLowerCase() === 'x';
          result.push(
            `<li style="list-style-type: none; display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem;">
              <input type="checkbox" ${isChecked ? 'checked' : ''} disabled style="margin: 0; pointer-events: none;" />
              <span>${formatInline(checklistMatch[2])}</span>
            </li>`
          );
        } else {
          result.push(`<li style="margin-bottom: 0.25rem;">${formatInline(itemContent)}</li>`);
        }
      }
      // Paragraph
      else {
        if (inList) { result.push('</ul>'); inList = false; }
        result.push(`<p style="margin-bottom: 1rem; color: #d1d5db;">${formatInline(trimmed)}</p>`);
      }
    }
    
    if (inList) {
      result.push('</ul>');
    }
    
    return result.join('\n');
  };

  return (
    <div className="result-section">
      <div className="result-tabs-header">
        <button
          type="button"
          onClick={() => { setActiveTab('formatted'); setIsEditing(false); }}
          className={`result-tab ${activeTab === 'formatted' ? 'active' : ''}`}
        >
          Strukturiert ({presetName})
        </button>
        <button
          type="button"
          onClick={() => { setActiveTab('raw'); setIsEditing(false); }}
          className={`result-tab ${activeTab === 'raw' ? 'active' : ''}`}
        >
          Roh-Transkript
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          {activeTab === 'formatted' 
            ? 'KI-formatiertes Ergebnis mit Markdown' 
            : 'Unverändertes Ergebnis der Spracherkennung'}
        </div>
        
        <div className="result-actions">
          {isEditing ? (
            <>
              <button onClick={handleSave} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
                Speichern
              </button>
              <button onClick={() => {
                setIsEditing(false);
                setEditedFormatted(formattedOutput);
                setEditedRaw(rawTranscript);
              }} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
                Abbrechen
              </button>
            </>
          ) : (
            <button onClick={() => setIsEditing(true)} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
              Bearbeiten
            </button>
          )}
          
          <button onClick={handleCopy} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
            {copySuccess ? 'Kopiert! ✓' : 'Kopieren'}
          </button>
          
          <button onClick={handleDownload} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
            Ausgeben (.md)
          </button>
        </div>
      </div>

      <div className="result-content-box">
        {isEditing ? (
          <textarea
            className="result-content-editor"
            value={activeTab === 'formatted' ? editedFormatted : editedRaw}
            onChange={(e) => {
              if (activeTab === 'formatted') {
                setEditedFormatted(e.target.value);
              } else {
                setEditedRaw(e.target.value);
              }
            }}
          />
        ) : (
          <div 
            className="markdown-body"
            dangerouslySetInnerHTML={{ 
              __html: activeTab === 'formatted' 
                ? renderMarkdown(editedFormatted) 
                : renderMarkdown(editedRaw) 
            }}
          />
        )}
      </div>
    </div>
  );
};
