import { Component } from 'react'
import { navigateTo } from '../shared/utils/navigation'

export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('DevFolio crashed:', error, info?.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div style={{ padding: 32, fontFamily: 'system-ui, sans-serif', maxWidth: 640 }}>
        <h1 style={{ fontSize: 20, margin: '0 0 8px' }}>Something went wrong</h1>
        <p style={{ color: '#52525b', margin: '0 0 16px' }}>
          This page failed to render. Reload, or go back home.
        </p>
        <pre style={{ background: '#f4f4f5', padding: 12, borderRadius: 8, overflow: 'auto', fontSize: 12 }}>
          {String(this.state.error?.message || this.state.error)}
        </pre>
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault()
            this.setState({ error: null })
            navigateTo('/')
          }}
        >
          Back to home
        </a>
      </div>
    )
  }
}
