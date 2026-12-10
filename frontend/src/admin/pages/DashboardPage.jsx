import { Activity } from 'lucide-react'
import { motion } from 'motion/react'
import { isApiConfigured } from '../../shared/api/apiClient'
import {
  getPortfolioSectionOverview,
  getPortfolioStatistics,
  getRecentActivity,
} from '../services/portfolioStats'

const CARD_EASE = [0.22, 1, 0.36, 1]

function formatActivityDate(isoString) {
  const ts = Date.parse(isoString)
  if (Number.isNaN(ts)) return ''
  return new Date(ts).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}

export default function DashboardPage({ onNavigate }) {
  const stats = getPortfolioStatistics()
  const sections = getPortfolioSectionOverview()
  const recentActivity = getRecentActivity()

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: CARD_EASE }}
    >
      <div className="adm-page-head">
        <div>
          <h1 className="adm-page-title">Admin Dashboard</h1>
          <p className="adm-page-subtitle">
            Portfolio overview derived from current workspace data modules.
          </p>
        </div>

        <span className="adm-mono-pill">
          <span className="adm-status-dot" aria-hidden="true" />
          {isApiConfigured ? 'Connected Workspace' : 'Frontend Workspace'}
        </span>
      </div>

      {/* Statistics Grid */}
      <section aria-label="Portfolio statistics" className="adm-stats-grid">
        {stats.map((stat, index) => {
          const Icon = stat.icon
          return (
            <motion.button
              key={stat.id}
              type="button"
              className="adm-stat-card"
              onClick={() => onNavigate(stat.route)}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.22,
                delay: index * 0.03,
                ease: CARD_EASE,
              }}
            >
              <div className="adm-stat-top">
                <span className="adm-stat-label">{stat.label}</span>
                <span className="adm-stat-icon" aria-hidden="true">
                  <Icon size={14} />
                </span>
              </div>

              <div
                className={`adm-stat-value ${
                  stat.available ? '' : 'is-unavailable'
                }`}
              >
                {stat.available ? stat.value : 'Unavailable'}
              </div>

              <div className="adm-stat-meta">
                <span>{stat.statusText}</span>
                <span className="adm-stat-source">{stat.source}</span>
              </div>
            </motion.button>
          )
        })}
      </section>

      {/* Section Overview & Recent Activity */}
      <div className="adm-two-col">
        <section className="adm-panel" aria-label="Portfolio section overview">
          <div className="adm-panel-head">
            <h2 className="adm-panel-title">Portfolio Section Overview</h2>
            <span className="adm-panel-sub">{sections.length} sections</span>
          </div>

          <div className="adm-list">
            {sections.map((section) => (
              <button
                key={section.id}
                type="button"
                className="adm-list-row"
                onClick={() => onNavigate(section.route)}
              >
                <div>
                  <div className="adm-list-name">{section.name}</div>
                  <div className="adm-list-source">{section.source}</div>
                </div>
                <span
                  className={`adm-badge ${
                    section.tone === 'active' ? 'is-active' : ''
                  }`}
                >
                  {section.state}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="adm-panel" aria-label="Recent activity">
          <div className="adm-panel-head">
            <h2 className="adm-panel-title">Recent Activity</h2>
            <span className="adm-panel-sub">
              {recentActivity.length > 0
                ? `${recentActivity.length} recent`
                : 'Audit log'}
            </span>
          </div>

          {recentActivity.length === 0 ? (
            <div className="adm-empty">
              <div className="adm-empty-icon" aria-hidden="true">
                <Activity size={17} />
              </div>
              <h3 className="adm-empty-title">No activity recorded</h3>
              <p className="adm-empty-desc">
                Recent content additions, contact messages, and security updates
                will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="adm-list">
              {recentActivity.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  className="adm-list-row"
                  onClick={() => onNavigate(entry.route)}
                >
                  <div>
                    <div className="adm-list-name">{entry.title}</div>
                    <div className="adm-list-source">
                      {entry.meta}
                      {entry.timestamp
                        ? ` · ${formatActivityDate(entry.timestamp)}`
                        : ''}
                    </div>
                  </div>
                  <span
                    className={`adm-badge ${
                      entry.tone === 'active' ? 'is-active' : ''
                    }`}
                  >
                    {entry.badge}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </motion.div>
  )
}
