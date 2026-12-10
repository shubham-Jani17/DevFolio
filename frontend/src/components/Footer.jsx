import { usePortfolioSettings } from '../shared/storage/portfolioStorage'

export default function Footer() {
  const settings = usePortfolioSettings()
  const footerText = settings.general?.footerText || 'Shubham Jani'

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <span>{footerText}</span>
      </div>
    </footer>
  )
}
