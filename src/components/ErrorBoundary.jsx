import { Component } from 'react'

class ErrorBoundary extends Component {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    console.error('The application encountered a rendering error.', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="app-error" role="alert">
          <h1>Fixly HMS could not display this page</h1>
          <p>Your saved browser data has not been intentionally changed. Reload the app, and if the problem persists, check the records saved on this device.</p>
          <button type="button" className="primary-button" onClick={() => window.location.reload()}>Reload application</button>
        </main>
      )
    }
    return this.props.children
  }
}

export default ErrorBoundary
