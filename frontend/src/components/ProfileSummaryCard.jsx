import Icons from './Icons.jsx'

// ProfileSummaryCard — adapted from frontendjoe "React Cards Part 09" (Card9).
// The job-card layout (circle logo overlapping the top edge, centered headline
// on mobile / left-aligned from 430px, details row, footer badge + round
// actions) re-scoped to Church System tokens in theme.css (.mc-* classes), so
// it follows light/dark and the 7 palettes. All labels arrive as props: the
// caller owns i18n and passes only real data (no invented match percentages).
export default function ProfileSummaryCard({
  initials, name, line2, line3, dateLabel,
  newCount, newLabel, attendanceLabel, attendancePct,
  completionPct, completionLabel,
  saved, onShare, onToggleSave, shareLabel, saveLabel,
}) {
  return (
    <div className="mc-card">
      <div className="mc-logo" aria-hidden="true">{initials}</div>
      <div className="mc-main">
        <h2>{name}</h2>
        <h3>{line2}</h3>
        <h4>{line3}</h4>
        <h5>{dateLabel}</h5>
      </div>
      <div className="mc-details">
        <span className="mc-detail-main">{newCount}<em> {newLabel}</em></span>
        <span className="mc-detail-date">{attendanceLabel} {attendancePct}%</span>
      </div>
      <div className="mc-footer">
        <div className="mc-badge">
          <span className="mc-badge-avatar" aria-hidden="true">{initials}</span>
          <p><em>{completionPct}%</em> <span className="mc-badge-text">{completionLabel}</span></p>
        </div>
        <button type="button" onClick={onShare} aria-label={shareLabel} title={shareLabel}>
          <Icons.Copy size={17} />
        </button>
        <button type="button" onClick={onToggleSave} aria-pressed={saved} aria-label={saveLabel} title={saveLabel}>
          <Icons.Star size={17} color={saved ? 'var(--primary)' : 'currentColor'} fill={saved ? 'var(--primary)' : 'none'} />
        </button>
      </div>
    </div>
  )
}
