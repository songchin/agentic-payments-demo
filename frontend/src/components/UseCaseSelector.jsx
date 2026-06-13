import { useState, useRef, useEffect } from 'react'
import './UseCaseSelector.css'

const GROUPS = [
  { label: 'Consumer',             ids: ['concert', 'luxury', 'cart'] },
  { label: 'B2B · Enterprise',     ids: ['supply-chain', 'corporate-travel', 'healthcare', 'freight'] },
  { label: 'Infrastructure · A2A', ids: ['micro-compute', 'micropayment'] },
]

export default function UseCaseSelector({ configs, activeId, onChange, disabled }) {
  const [open,     setOpen]     = useState(false)
  const [expanded, setExpanded] = useState(true)
  const wrapRef = useRef(null)
  const active  = configs[activeId] ?? Object.values(configs)[0]

  useEffect(() => {
    const close = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  useEffect(() => { setExpanded(true); setOpen(false) }, [activeId])

  return (
    <div className="ucs-wrapper" ref={wrapRef}>

      {/* ── Trigger row (position:relative scoped here so dropdown anchors to trigger, not full wrapper) ── */}
      <div className="ucs-trigger-row">
      <button
        className={`ucs-trigger ${open ? 'open' : ''} ${disabled ? 'disabled' : ''}`}
        onClick={() => !disabled && setOpen(o => !o)}
      >
        <span className="ucs-trigger-icon">{active.icon}</span>
        <span className="ucs-trigger-title">{active.title}</span>
        <div className="ucs-trigger-right">
          {active.tags?.slice(0, 2).map(tag => (
            <span key={tag} className="ucs-tag">{tag}</span>
          ))}
          <span className={`ucs-chevron ${open ? 'open' : ''}`}>▾</span>
        </div>
      </button>

      {/* ── Dropdown list ── */}
      {open && (
        <div className="ucs-dropdown" role="listbox">
          {GROUPS.map(group => {
            const items = group.ids.filter(id => configs[id])
            if (!items.length) return null
            return (
              <div key={group.label} className="ucs-group">
                <div className="ucs-group-label">{group.label}</div>
                {items.map(id => {
                  const c = configs[id]
                  return (
                    <button
                      key={id}
                      className={`ucs-option ${id === activeId ? 'active' : ''}`}
                      role="option"
                      aria-selected={id === activeId}
                      onClick={() => { onChange(id); setOpen(false) }}
                    >
                      <span className="ucs-opt-icon">{c.icon}</span>
                      <span className="ucs-opt-title">{c.title}</span>
                      <div className="ucs-opt-tags">
                        {c.tags?.slice(0, 2).map(tag => (
                          <span key={tag} className="ucs-tag small">{tag}</span>
                        ))}
                      </div>
                    </button>
                  )
                })}
              </div>
            )
          })}
        </div>
      )}

      </div>{/* end ucs-trigger-row */}

      {/* ── Info card ── */}
      {active.why && (
        <div className="ucs-card">
          <div className="ucs-card-header">
            <div className="ucs-card-title">
              <span className="ucs-card-icon">{active.icon}</span>
              <span>{active.title}</span>
              <div className="ucs-card-tags">
                {active.tags?.map(tag => <span key={tag} className="ucs-tag">{tag}</span>)}
              </div>
            </div>
            <button className="ucs-toggle" onClick={() => setExpanded(e => !e)} title={expanded ? 'Collapse' : 'Expand'}>
              {expanded ? '−' : '+'}
            </button>
          </div>

          {expanded && (
            <div className="ucs-card-body">
              <div className="ucs-section">
                <div className="ucs-section-label">Why it matters</div>
                <p className="ucs-text">{active.why}</p>
              </div>

              {active.agentFlow?.length > 0 && (
                <div className="ucs-section">
                  <div className="ucs-section-label">Agent flow</div>
                  <div className="ucs-flow">
                    {active.agentFlow.map((step, i) => (
                      <div key={i} className="ucs-flow-step">
                        <span className="ucs-flow-num">{i + 1}</span>
                        <span>{step}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="ucs-section">
                <div className="ucs-section-label">Real-world example</div>
                <p className="ucs-text ucs-example">{active.realWorld}</p>
              </div>

              {active.stats && (
                <div className="ucs-stats">
                  <div className="ucs-stat"><span>⏱</span><span>{active.stats.settlementTime}</span></div>
                  <div className="ucs-stat"><span>💰</span><span>{active.stats.saving}</span></div>
                  <div className="ucs-stat">
                    <span>👤</span>
                    <span>{active.stats.humanTouchpoints === 0 ? 'Fully autonomous' : `${active.stats.humanTouchpoints} human gate`}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

    </div>
  )
}
