import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <section className="empty" style={{ marginTop: '40px' }}>
      <h1 style={{ fontSize: '48px', color: 'var(--primary)', lineHeight: 1 }}>404</h1>
      <h3>Page Not Found</h3>
      <p>The page you are looking for doesn’t exist or may have been moved.</p>
      <Link to="/" className="btn btn-primary">
        Back to Dashboard
      </Link>
    </section>
  )
}