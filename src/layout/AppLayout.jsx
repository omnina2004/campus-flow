
import { useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Header from './Header.jsx'
import Sidebar from './Sidebar.jsx'
import { EmptyState, LoadingState, ModalHost, Toasts, useApp } from '../Components.jsx'

export default function AppLayout() {
  const { loaded, loadError, reload } = useApp()
  const { pathname } = useLocation()
  const mainRef = useRef(null)

  useEffect(() => {
    window.scrollTo(0, 0)
    if (mainRef.current) mainRef.current.focus({ preventScroll: true })
  }, [pathname])

  let content

  if (!loaded) {
    content = <LoadingState text="Loading your planner…" />
  } else if (loadError) {
    content = (
      <EmptyState title="Could not load your data" text={loadError}>
        <button className="btn btn-primary" onClick={reload}>
          Try again
        </button>
      </EmptyState>
    )
  } else {
    content = <Outlet />
  }

  return (
    <div className="app-shell">
      <Header />
      <Sidebar />

      <main
        className="container"
        id="view"
        tabIndex={-1}
        ref={mainRef}
      >
        {content}
      </main>

      <Toasts />
      <ModalHost />
    </div>
  )
}
