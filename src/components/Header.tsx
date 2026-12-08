interface HeaderProps {
  onCreateTicket: () => void
}

export function Header({ onCreateTicket }: HeaderProps) {
  return (
    <header className="app-header">
      <a className="brand" href="#main-content" aria-label="SupportDesk ticket dashboard">
        <span className="brand-mark" aria-hidden="true">S</span>
        <span>SupportDesk</span>
      </a>
      <nav className="header-nav" aria-label="Primary navigation">
        <a className="nav-link active" href="#tickets">Tickets</a>
        <button type="button" className="primary-button header-create" onClick={onCreateTicket}>
          New ticket
        </button>
      </nav>
    </header>
  )
}
