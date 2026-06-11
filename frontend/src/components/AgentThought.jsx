import React from 'react';
import './AgentThought.css';

const TYPE_META = {
  plan:      { icon: '🗺️', label: 'Planning',    color: '#6366f1' },
  observe:   { icon: '👁️', label: 'Observing',   color: '#0891b2' },
  reason:    { icon: '🧠', label: 'Reasoning',   color: '#7c3aed' },
  decide:    { icon: '✅', label: 'Decision',    color: '#059669' },
  warn:      { icon: '⚠️', label: 'Caution',     color: '#d97706' },
  replan:    { icon: '🔄', label: 'Replanning',  color: '#dc2626' },
  execute:   { icon: '⚡', label: 'Executing',   color: '#0891b2' },
};

export default function AgentThought({ thoughts, thoughtsEndRef }) {
  return (
    <div className="thought-feed" role="log" aria-label="Agent reasoning feed">
      {thoughts.length === 0 && (
        <div className="thought-empty">
          <span className="thought-empty-icon">🤖</span>
          <p>Agent reasoning will appear here once deployed.<br />
          Watch the agent think through each decision in real time.</p>
        </div>
      )}
      {thoughts.map((t, i) => {
        const meta = TYPE_META[t.type] || TYPE_META.reason;
        return (
          <div key={i} className={`thought-bubble thought-${t.type}`} style={{ '--thought-color': meta.color }}>
            <div className="thought-meta">
              <span className="thought-icon">{meta.icon}</span>
              <span className="thought-label">{meta.label}</span>
              <span className="thought-ts">{t.ts}</span>
            </div>
            <p className="thought-text">{t.text}</p>
          </div>
        );
      })}
      <div ref={thoughtsEndRef} />
    </div>
  );
}
