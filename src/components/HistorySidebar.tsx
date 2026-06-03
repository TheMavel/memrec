// src/components/HistorySidebar.tsx
import React, { useState } from 'react';

export interface HistoryItem {
  id: string;
  title: string;
  date: string;
  rawTranscript: string;
  formattedOutput: string;
  presetName: string;
}

interface HistorySidebarProps {
  items: HistoryItem[];
  selectedItemId: string | null;
  onSelectItem: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onNewNote: () => void;
  isOpen: boolean;
  onClose: () => void;
}

export const HistorySidebar: React.FC<HistorySidebarProps> = ({
  items,
  selectedItemId,
  onSelectItem,
  onDeleteItem,
  onNewNote,
  isOpen,
  onClose
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredItems = items.filter(item => {
    const query = searchQuery.toLowerCase();
    return (
      item.title.toLowerCase().includes(query) ||
      item.rawTranscript.toLowerCase().includes(query) ||
      item.formattedOutput.toLowerCase().includes(query) ||
      item.presetName.toLowerCase().includes(query)
    );
  });

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      // Format as DD.MM.YYYY, HH:MM
      return date.toLocaleString('de-DE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return dateStr;
    }
  };

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-header">
        <div className="sidebar-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--accent-color)' }}>
            <path d="M12 8v4l3 3"></path>
            <circle cx="12" cy="12" r="10"></circle>
          </svg>
          Verlauf ({items.length})
        </div>
        
        <div style={{ display: 'flex', gap: '0.25rem' }}>
          {/* Close button for mobile views */}
          <button 
            type="button" 
            onClick={onClose} 
            className="btn btn-secondary btn-icon-only sidebar-toggle-btn"
            style={{ width: '32px', height: '32px' }}
            aria-label="Menü schließen"
          >
            &times;
          </button>
        </div>
      </div>

      <div style={{ padding: '0.75rem' }}>
        <button
          type="button"
          onClick={onNewNote}
          className="btn btn-primary"
          style={{ width: '100%', padding: '0.6rem' }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" x2="12" y1="5" y2="19"></line>
            <line x1="5" x2="19" y1="12" y2="12"></line>
          </svg>
          Neue Notiz
        </button>
      </div>

      <div className="sidebar-search">
        <div className="search-input-wrapper">
          <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" x2="16.65" y1="21" y2="16.65"></line>
          </svg>
          <input
            type="text"
            className="search-input"
            placeholder="Suchen..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="sidebar-list">
        {filteredItems.length === 0 ? (
          <div className="empty-history-text">
            {searchQuery ? 'Keine Treffer gefunden.' : 'Noch keine Aufnahmen vorhanden. Starte deine erste Aufnahme!'}
          </div>
        ) : (
          filteredItems.map((item) => (
            <div
              key={item.id}
              className={`history-item ${selectedItemId === item.id ? 'active' : ''}`}
              onClick={() => onSelectItem(item.id)}
            >
              <div className="history-item-header">
                <span className="history-item-title" title={item.title}>
                  {item.title}
                </span>
                <button
                  type="button"
                  className="delete-history-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm('Möchtest du diese Notiz unwiderruflich löschen?')) {
                      onDeleteItem(item.id);
                    }
                  }}
                  aria-label="Notiz löschen"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                  </svg>
                </button>
              </div>
              <div className="history-item-preview">
                {item.rawTranscript || 'Kein Text vorhanden...'}
              </div>
              <div className="history-item-footer">
                <span className="history-item-date">{formatDate(item.date)}</span>
                <span className="history-item-badge">{item.presetName}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  );
};
