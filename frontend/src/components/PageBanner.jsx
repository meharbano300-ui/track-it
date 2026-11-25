/**
 * Illustrated page header. The artwork lives in /public/banners/<image>.svg (offline friendly, no external requests).
 * children = optional action area on the right (buttons, search box ...)
 */
export default function PageBanner({ image, eyebrow, title, accent, sub, children }) {
  return (
    <section className="page-banner" style={{ backgroundImage: `url(/banners/${image}.svg)` }}>
      <div className="page-banner-text">
        {eyebrow && <span className="banner-eyebrow">{eyebrow}</span>}
        <h1>{title}{accent && <> <span>{accent}</span></>}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children && <div className="page-banner-actions">{children}</div>}
    </section>
  )
}
