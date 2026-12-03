import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../../atoms/Icon/Icon'
import './CustomSelect.css'

const OPTION_HEIGHT = 38
const PANEL_MAX_HEIGHT = 240
const MIN_PANEL_HEIGHT = 96
const VIEWPORT_MARGIN = 12
const PANEL_GAP = 4

export function CustomSelect({
  id,
  value = '',
  onChange,
  options = [],
  placeholder = 'Seleccionar',
  disabled = false,
  hasError = false,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [placement, setPlacement] = useState({ left: 0, width: 0, top: null, bottom: null })
  const [maxHeight, setMaxHeight] = useState(PANEL_MAX_HEIGHT)
  const [activeIndex, setActiveIndex] = useState(-1)
  const triggerRef = useRef(null)
  const listboxId = useId()

  const selectedIndex = options.findIndex((option) => String(option.value) === String(value))
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null

  // Mide el espacio disponible alrededor del disparador y decide si el panel
  // se despliega hacia abajo o hacia arriba para no salirse de la pantalla.
  const updatePlacement = useCallback(() => {
    const trigger = triggerRef.current
    if (!trigger) return

    const rect = trigger.getBoundingClientRect()
    const desired = Math.min(options.length * OPTION_HEIGHT + 8, PANEL_MAX_HEIGHT)
    const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_MARGIN
    const spaceAbove = rect.top - VIEWPORT_MARGIN
    const openUpward = spaceBelow < desired && spaceAbove > spaceBelow

    setPlacement({
      left: rect.left,
      width: rect.width,
      top: openUpward ? null : rect.bottom + PANEL_GAP,
      bottom: openUpward ? window.innerHeight - rect.top + PANEL_GAP : null,
    })
    setMaxHeight(
      Math.max(MIN_PANEL_HEIGHT, Math.min(desired, openUpward ? spaceAbove : spaceBelow))
    )
  }, [options.length, setPlacement, setMaxHeight])

  const close = useCallback(() => {
    setIsOpen(false)
    setActiveIndex(-1)
  }, [])

  const selectOptionAt = (index) => {
    const option = options[index]
    if (!option) return
    onChange?.(String(option.value))
    close()
    triggerRef.current?.focus()
  }

  const openListbox = () => {
    updatePlacement()
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0)
    setIsOpen(true)
    triggerRef.current?.focus()
  }

  useEffect(() => {
    if (!isOpen) return

    const handleDocumentPointerDown = (event) => {
      if (triggerRef.current?.contains(event.target)) return
      if (event.target.closest?.('[data-custom-select-panel]')) return
      close()
    }

    const handleDocumentKeyDown = (event) => {
      if (event.key !== 'Escape') return
      // Evita que Escape burbuquee hasta el listener del modal y lo cierre
      event.stopPropagation()
      close()
      triggerRef.current?.focus()
    }

    const handleReposition = () => updatePlacement()

    document.addEventListener('pointerdown', handleDocumentPointerDown)
    document.addEventListener('keydown', handleDocumentKeyDown)
    window.addEventListener('resize', handleReposition)
    // Captura para reposicionar también al hacer scroll dentro del modal
    document.addEventListener('scroll', handleReposition, true)

    return () => {
      document.removeEventListener('pointerdown', handleDocumentPointerDown)
      document.removeEventListener('keydown', handleDocumentKeyDown)
      window.removeEventListener('resize', handleReposition)
      document.removeEventListener('scroll', handleReposition, true)
    }
  }, [isOpen, updatePlacement, close])

  const handleTriggerKeyDown = (event) => {
    if (disabled) return

    if (event.key === 'Escape') {
      if (isOpen) {
        // Evita que Escape cierre también el modal detrás
        event.stopPropagation()
        close()
      }
      return
    }

    if (event.key === 'Tab' && isOpen) {
      // El foco se mueve: cerramos el panel para no dejarlo huérfano
      close()
      return
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!isOpen) {
        openListbox()
        return
      }
      const direction = event.key === 'ArrowDown' ? 1 : -1
      setActiveIndex((current) => {
        const count = options.length
        if (count === 0) return current
        const next = current + direction
        if (next < 0) return count - 1
        if (next >= count) return 0
        return next
      })
      return
    }

    if (!isOpen) return

    if (event.key === 'Home') {
      event.preventDefault()
      setActiveIndex(0)
      return
    }
    if (event.key === 'End') {
      event.preventDefault()
      setActiveIndex(options.length - 1)
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      selectOptionAt(activeIndex)
    }
  }

  const triggerClassName = [
    'customSelectTrigger',
    hasError ? 'customSelectTriggerError' : '',
    isOpen ? 'customSelectTriggerOpen' : '',
  ]
    .filter(Boolean)
    .join(' ')

  const optionClassName = (isSelected, isActive) =>
    [
      'customSelectOption',
      isSelected ? 'customSelectOptionSelected' : '',
      isActive ? 'customSelectOptionActive' : '',
    ]
      .filter(Boolean)
      .join(' ')

  return (
    <div className="customSelectRoot">
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        className={triggerClassName}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listboxId : undefined}
        aria-activedescendant={
          isOpen && activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined
        }
        onClick={() => (isOpen ? close() : openListbox())}
        onKeyDown={handleTriggerKeyDown}
      >
        <span
          className={
            selectedOption ? 'customSelectValue' : 'customSelectValue customSelectPlaceholder'
          }
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <Icon
          name="chevronDown"
          size={16}
          className={`customSelectChevron ${isOpen ? 'customSelectChevronOpen' : ''}`}
        />
      </button>

      {isOpen &&
        createPortal(
          <div
            data-custom-select-panel=""
            id={listboxId}
            role="listbox"
            aria-labelledby={id}
            className={`customSelectPanel ${
              placement.top !== null ? 'customSelectPanelBelow' : 'customSelectPanelAbove'
            }`}
            style={{
              left: `${placement.left}px`,
              width: `${placement.width}px`,
              maxHeight: `${maxHeight}px`,
              ...(placement.top !== null
                ? { top: `${placement.top}px` }
                : { bottom: `${placement.bottom}px` }),
            }}
          >
            {options.map((option, index) => {
              const isSelected = String(option.value) === String(value)
              const isActive = index === activeIndex
              return (
                <button
                  key={String(option.value)}
                  id={`${listboxId}-option-${index}`}
                  type="button"
                  role="option"
                  tabIndex={-1}
                  aria-selected={isSelected}
                  className={optionClassName(isSelected, isActive)}
                  onClick={() => selectOptionAt(index)}
                  onMouseEnter={() => setActiveIndex(index)}
                >
                  <span className="customSelectOptionLabel">{option.label}</span>
                  {isSelected && (
                    <Icon name="check" size={14} className="customSelectOptionCheck" />
                  )}
                </button>
              )
            })}
          </div>,
          document.body
        )}
    </div>
  )
}
