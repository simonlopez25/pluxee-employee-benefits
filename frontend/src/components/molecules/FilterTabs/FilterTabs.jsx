import './FilterTabs.css'

const DEFAULT_TABS = [
  { key: 'all', label: 'Todos' },
  { key: 'active', label: 'Activos' },
  { key: 'inactive', label: 'Inactivos' },
  { key: 'basic', label: 'Básicos' },
]

export function FilterTabs({ activeFilter, onFilterChange, counts = {}, tabs = DEFAULT_TABS }) {
  return (
    <div className="filterTabsContainer">
      {tabs.map((tab) => {
        const isActive = activeFilter === tab.key
        const buttonClass = isActive ? 'filterTabButtonActive' : 'filterTabButton'

        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onFilterChange(tab.key)}
            className={`filterTabBase ${buttonClass}`}
          >
            <span className="filterTabLabel">{tab.label}</span>
            {counts[tab.key] !== undefined && (
              <span className={`filterTabCount ${isActive ? 'filterTabCountActive' : ''}`}>
                {counts[tab.key]}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
