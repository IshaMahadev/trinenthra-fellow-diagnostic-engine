import { useState } from 'react'
import './AnalysisPanel.css'

const DIMENSION_LABELS = {
  execution: 'Driving Execution',
  systems_building: 'Systems Building',
  kpi_impact: 'KPI Impact',
  change_management: 'Change Management',
}
const DIMENSION_DESC = {
  execution: 'Task completion, follow-through, initiative within scope',
  systems_building: 'Trackers, SOPs, tools that survive after the Fellow leaves',
  kpi_impact: 'Measurable business outcome improvements',
  change_management: 'Getting floor teams to adopt new processes',
}

function ScoreBadge({ score, label, band, confidence }) {
  const color = score <= 3 ? 'red' : score <= 6 ? 'amber' : 'green'
  const bandColors = { 'Need Attention': 'red', Productivity: 'amber', Performance: 'green' }

  return (
    <div className={`score-badge score-badge--${color}`}>
      <div className="score-big">{score}</div>
      <div className="score-details">
        <div className="score-label">{label}</div>
        <div className={`score-band band--${bandColors[band] || 'amber'}`}>{band}</div>
        <div className="score-conf">Confidence: <span>{confidence}</span></div>
      </div>
    </div>
  )
}

function EvidenceCard({ item, idx }) {
  const [expanded, setExpanded] = useState(false)
  const sigColors = { positive: 'green', negative: 'red', neutral: 'blue' }
  const sigIcons = { positive: '↑', negative: '↓', neutral: '→' }
  const color = sigColors[item.signal] || 'blue'

  return (
    <div className={`evidence-card evidence-card--${color}`} style={{ animationDelay: `${idx * 0.05}s` }}>
      <div className="evidence-header" onClick={() => setExpanded(v => !v)}>
        <span className={`sig-badge sig-badge--${color}`}>
          {sigIcons[item.signal]} {item.signal}
        </span>
        <span className="dim-tag">{DIMENSION_LABELS[item.dimension] || item.dimension}</span>
        <span className="expand-icon">{expanded ? '−' : '+'}</span>
      </div>
      <div className="evidence-quote">"{item.quote}"</div>
      {expanded && item.interpretation && (
        <div className="evidence-interp">{item.interpretation}</div>
      )}
    </div>
  )
}

function KpiCard({ item }) {
  const isSystem = item.type === 'system'
  return (
    <div className="kpi-card">
      <div className="kpi-name">{item.kpi}</div>
      <div className="kpi-evidence">{item.evidence}</div>
      <span className={`kpi-type ${isSystem ? 'kpi-type--system' : 'kpi-type--personal'}`}>
        {isSystem ? '⊕ System-driven' : '◎ Personally driven'}
      </span>
      {item.note && <div className="kpi-note">{item.note}</div>}
    </div>
  )
}

export default function AnalysisPanel({ analysis, transcript }) {
  const [activeTab, setActiveTab] = useState('overview')

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'evidence', label: `Evidence (${analysis.evidence?.length || 0})` },
    { id: 'kpis', label: `KPIs (${analysis.kpiMapping?.length || 0})` },
    { id: 'gaps', label: `Gaps & Questions` },
  ]

  const coveredDimensions = new Set(analysis.evidence?.map(e => e.dimension) || [])
  const allDimensions = ['execution', 'systems_building', 'kpi_impact', 'change_management']

  return (
    <div className="analysis-panel fade-in">
      {/* Score row */}
      <div className="score-row">
        <ScoreBadge
          score={analysis.score}
          label={analysis.scoreLabel}
          band={analysis.band}
          confidence={analysis.confidence}
        />
        <div className="justification-block">
          <div className="section-label">ASSESSMENT</div>
          <p className="justification-text">{analysis.justification}</p>
          {analysis.biasesDetected?.length > 0 && (
            <div className="biases">
              <span className="bias-icon">⚑</span>
              <div>
                <div className="bias-title">Supervisor Biases Detected</div>
                {analysis.biasesDetected.map((b, i) => (
                  <div key={i} className="bias-item">{typeof b === 'object' ? (b.name ? `${b.name}: ${b.explanation || ''}` : JSON.stringify(b)) : b}</div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Dimension coverage */}
      <div className="dimension-row">
        {allDimensions.map(d => {
          const covered = coveredDimensions.has(d)
          return (
            <div key={d} className={`dim-chip ${covered ? 'dim-chip--covered' : 'dim-chip--gap'}`}>
              <span>{covered ? '✓' : '✗'}</span>
              <span>{DIMENSION_LABELS[d]}</span>
            </div>
          )
        })}
      </div>

      {/* Tabs */}
      <div className="tabs">
        {tabs.map(t => (
          <button
            key={t.id}
            className={`tab ${activeTab === t.id ? 'tab--active' : ''}`}
            onClick={() => setActiveTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="tab-content">

        {activeTab === 'overview' && (
          <div className="overview-grid fade-in">
            {allDimensions.map(d => {
              const items = analysis.evidence?.filter(e => e.dimension === d) || []
              const hasGap = !coveredDimensions.has(d)
              return (
                <div key={d} className={`overview-card ${hasGap ? 'overview-card--gap' : ''}`}>
                  <div className="overview-card-header">
                    <span className="overview-dim">{DIMENSION_LABELS[d]}</span>
                    {hasGap
                      ? <span className="gap-badge">No data</span>
                      : <span className="covered-badge">{items.length} signal{items.length !== 1 ? 's' : ''}</span>
                    }
                  </div>
                  <div className="overview-card-desc">{DIMENSION_DESC[d]}</div>
                  {items.slice(0, 2).map((item, i) => (
                    <div key={i} className={`mini-quote mini-quote--${item.signal === 'positive' ? 'green' : item.signal === 'negative' ? 'red' : 'blue'}`}>
                      "{item.quote.slice(0, 90)}{item.quote.length > 90 ? '…' : ''}"
                    </div>
                  ))}
                </div>
              )
            })}
          </div>
        )}

        {activeTab === 'evidence' && (
          <div className="evidence-list fade-in">
            {analysis.evidence?.length > 0
              ? analysis.evidence.map((item, i) => <EvidenceCard key={i} item={item} idx={i} />)
              : <div className="empty-tab">No evidence extracted.</div>
            }
          </div>
        )}

        {activeTab === 'kpis' && (
          <div className="kpi-grid fade-in">
            {analysis.kpiMapping?.length > 0
              ? analysis.kpiMapping.map((item, i) => <KpiCard key={i} item={item} />)
              : <div className="empty-tab">No KPIs mapped.</div>
            }
          </div>
        )}

        {activeTab === 'gaps' && (
          <div className="gaps-section fade-in">
            <div className="section-label">COVERAGE GAPS</div>
            {analysis.gaps?.length > 0 ? (
              <div className="gaps-list">
                {analysis.gaps.map((gap, i) => (
                  <div key={i} className="gap-card">
                    <div className="gap-dim">{DIMENSION_LABELS[gap.dimension] || gap.dimension || 'General'}</div>
                    <div className="gap-detail">{gap.detail || (typeof gap === 'object' ? JSON.stringify(gap) : gap)}</div>
                  </div>
                ))}
              </div>
            ) : <div className="empty-tab">No major gaps detected.</div>}

            <div className="section-label" style={{ marginTop: 24 }}>FOLLOW-UP QUESTIONS</div>
            <div className="questions-list">
              {analysis.followUpQuestions?.map((q, i) => (
                <div key={i} className="question-card">
                  <div className="question-num">{i + 1}</div>
                  <div className="question-content">
                    <div className="question-text">{q.question || (typeof q === 'object' ? JSON.stringify(q) : q)}</div>
                    {q.targetGap && (
                      <div className="question-meta">
                        <span className="q-target">{DIMENSION_LABELS[q.targetGap] || q.targetGap}</span>
                        {q.lookingFor && <span className="q-looking">Looking for: {q.lookingFor}</span>}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

      <div className="draft-notice">
        ◈ This is an AI-generated draft. Review each finding carefully before finalizing.
      </div>
    </div>
  )
}
