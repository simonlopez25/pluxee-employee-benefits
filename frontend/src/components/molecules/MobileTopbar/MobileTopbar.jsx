import './MobileTopbar.css'

export function MobileTopbar({ open, onToggle }) {
  return (
    <header className="mobileTopbar">
      <button
        type="button"
        className="mobileTopbarToggle"
        onClick={onToggle}
        aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
        aria-expanded={open}
      >
        <span className="mobileTopbarBurger" aria-hidden="true" />
      </button>
      <div className="mobileTopbarBrand">
        <span className="mobileTopbarBrandBold">pluxee</span>
        <span className="mobileTopbarBrandDot">.</span>
        <span className="mobileTopbarBrandRegular">benefits</span>
      </div>
    </header>
  )
}
