import React from 'react';
import './ProtocolBar.css';

const steps = [
  { key: 'STANDBY', label: 'Staged' },
  { key: 'HANDSHAKE_INIT', label: '402 Challenge' },
  { key: 'CHALLENGE_VERIFIED', label: 'Proof Signed' },
  { key: 'M2M_TUNNEL_SECURED', label: 'Channel Open' },
  { key: 'TERMINATED', label: 'Session Closed' },
  { key: 'FAILED', label: 'Aborted' },
];

export default function ProtocolBar({ currentStep }) {
  return (
    <div className="protocol-bar">
      {steps.map((s, idx) => (
        <div
          key={s.key}
          className={`protocol-step ${currentStep === s.key ? 'active' : ''} ${currentStep === 'FAILED' && s.key === 'FAILED' ? 'error' : ''}`}
        >
          <div className="step-index">{idx + 1}</div>
          <div className="step-label">{s.label}</div>
        </div>
      ))}
    </div>
  );
}
