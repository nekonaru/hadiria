export default function AttendLoading() {
  return (
    <div className="center-page">
      <div className="participant-card card skeleton-card" aria-busy="true">
        <span className="sr-only">Menyiapkan form absen...</span>
        <div className="skeleton skeleton-line skeleton-line-short" />
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line skeleton-line-short" />
      </div>
    </div>
  )
}
