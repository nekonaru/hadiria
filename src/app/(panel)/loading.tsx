export default function PanelLoading() {
  return (
    <div aria-busy="true">
      <span className="sr-only">Memuat...</span>
      <div className="grid grid-cards">
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <div className="card skeleton-card" key={index}>
            <div className="skeleton skeleton-line skeleton-line-short" />
            <div className="skeleton skeleton-line" />
            <div className="skeleton skeleton-line skeleton-line-short" />
            <div className="skeleton skeleton-line" />
          </div>
        ))}
      </div>
    </div>
  )
}
