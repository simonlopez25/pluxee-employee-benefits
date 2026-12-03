import { useState } from 'react'
import { Icon } from '../../atoms/Icon/Icon'
import { CustomSelect } from '../CustomSelect/CustomSelect'
import './DataTableFilter.css'

export function DataTableFilter({
  filters,
  onFilterChange,
  onClear,
  options = {},
  layout = 'horizontal',
}) {
  const [localFilters, setLocalFilters] = useState(filters)

  const handleChange = (key, value) => {
    const newFilters = { ...localFilters, [key]: value }
    setLocalFilters(newFilters)
    onFilterChange(newFilters)
  }

  const handleClear = () => {
    const cleared = {}
    Object.keys(localFilters).forEach((key) => {
      cleared[key] = ''
    })
    setLocalFilters(cleared)
    onFilterChange(cleared)
    onClear?.()
  }

  const hasActiveFilters = Object.values(localFilters).some(
    (v) => v !== '' && v !== null && v !== undefined
  )

  return (
    <div className={`dataTableFilter ${layout === 'vertical' ? 'vertical' : ''}`}>
      <div className="dataTableFilterFields">
        {Object.keys(filters).map((key) => {
          const opt = options[key] || {}
          return (
            <div key={key} className="dataTableFilterField">
              {opt.label && <label className="dataTableFilterLabel">{opt.label}</label>}
              {opt.type === 'select' ? (
                <CustomSelect
                  value={localFilters[key] || ''}
                  options={opt.options || []}
                  onChange={(v) => handleChange(key, v)}
                  placeholder={opt.placeholder || 'Todos'}
                  className="dataTableFilterSelect"
                />
              ) : opt.type === 'date' ? (
                <input
                  type="date"
                  className="dataTableFilterInput"
                  value={localFilters[key] || ''}
                  onChange={(e) => handleChange(key, e.target.value)}
                  placeholder={opt.placeholder}
                />
              ) : (
                <input
                  type="text"
                  className="dataTableFilterInput"
                  value={localFilters[key] || ''}
                  onChange={(e) => handleChange(key, e.target.value)}
                  placeholder={opt.placeholder || `Filtrar por ${opt.label || key}`}
                />
              )}
            </div>
          )
        })}
      </div>

      {hasActiveFilters && (
        <button type="button" className="dataTableFilterClear" onClick={handleClear}>
          <Icon name="close" size={14} />
          <span>Limpiar filtros</span>
        </button>
      )}
    </div>
  )
}
