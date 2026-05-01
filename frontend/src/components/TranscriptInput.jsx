import './TranscriptInput.css'

export default function TranscriptInput({
  transcript, setTranscript,
  fellowName, setFellowName,
  company, setCompany,
  tenure, setTenure,
  loading, onRun, samples, onLoadSample
}) {
  const charCount = transcript.length

  return (
    <div className="input-panel">
      <div className="input-section-label">TRANSCRIPT</div>

      <div className="meta-row">
        <div className="meta-field">
          <label>Fellow Name</label>
          <input value={fellowName} onChange={e => setFellowName(e.target.value)} placeholder="e.g. Karthik N." />
        </div>
        <div className="meta-field">
          <label>Company</label>
          <input value={company} onChange={e => setCompany(e.target.value)} placeholder="e.g. Veerabhadra Auto" />
        </div>
        <div className="meta-field meta-field--sm">
          <label>Tenure</label>
          <input value={tenure} onChange={e => setTenure(e.target.value)} placeholder="e.g. 4 months" />
        </div>
      </div>

      <div className="textarea-wrap">
        <textarea
          className="transcript-textarea"
          value={transcript}
          onChange={e => setTranscript(e.target.value)}
          placeholder="Paste supervisor transcript here…&#10;&#10;This is the raw call transcript from the 10-15 min phone interview with the client supervisor."
          rows={16}
          disabled={loading}
        />
        <div className="char-count">{charCount > 0 ? `${charCount} chars` : ''}</div>
      </div>

      <button
        className="run-btn"
        onClick={onRun}
        disabled={loading || !transcript.trim()}
      >
        {loading ? (
          <>
            <span className="btn-spinner" />
            <span>Analyzing…</span>
          </>
        ) : (
          <>
            <span>◈</span>
            <span>Run Analysis</span>
          </>
        )}
      </button>

      <div className="divider" />

      <div className="input-section-label">LOAD SAMPLE</div>
      <div className="samples">
        {samples.map((s, i) => (
          <button
            key={i}
            className="sample-btn"
            onClick={() => onLoadSample(s.value)}
            disabled={loading}
          >
            <span className="sample-num">{i + 1}</span>
            <span>{s.label}</span>
          </button>
        ))}
      </div>

      <div className="rubric-legend">
        <div className="legend-title">RUBRIC QUICK REF</div>
        <div className="legend-item"><span className="legend-dot red" />1–3 Need Attention</div>
        <div className="legend-item"><span className="legend-dot amber" />4–6 Productivity</div>
        <div className="legend-item"><span className="legend-dot green" />7–10 Performance</div>
        <div className="legend-boundary">⚡ Critical: 6 (executor) vs 7 (problem identifier)</div>
      </div>
    </div>
  )
}
