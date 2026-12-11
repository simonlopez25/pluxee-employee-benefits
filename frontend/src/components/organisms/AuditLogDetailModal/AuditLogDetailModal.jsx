import { useEffect } from 'react'
import { Button } from '../../atoms/Button/Button'
import './AuditLogDetailModal.css'

function JsonFormatter({ data, indent = 0 }) {
  const INDENT_SIZE = 2

  const formatJson = (obj, currentIndent) => {
    const spacing = ' '.repeat(currentIndent * INDENT_SIZE)
    const nextSpacing = ' '.repeat((currentIndent + 1) * INDENT_SIZE)

    if (obj === null) return <span className="json-null">null</span>
    if (obj === undefined) return <span className="json-undefined">undefined</span>
    if (typeof obj === 'string')
      return (
        <span className="json-string">
          {'"'}
          {obj}
          {'"'}
        </span>
      )
    if (typeof obj === 'number') return <span className="json-number">{obj}</span>
    if (typeof obj === 'boolean') return <span className="json-boolean">{obj.toString()}</span>

    if (Array.isArray(obj)) {
      if (obj.length === 0) return <span className="json-brackets">[]</span>
      return (
        <span className="json-brackets">
          <span>[</span>
          <br />
          {obj.map((item, index) => (
            <span key={index} className="json-array-item">
              <span>{nextSpacing}</span>
              <JsonFormatter data={item} indent={currentIndent + 1} />
              {index < obj.length - 1 && <span className="json-comma">,</span>}
              <br />
            </span>
          ))}
          <span>{spacing}]</span>
        </span>
      )
    }

    if (typeof obj === 'object') {
      const keys = Object.keys(obj)
      if (keys.length === 0) return <span className="json-brackets">{{}}</span>
      return (
        <span className="json-brackets">
          <span>{'{'}</span>
          <br />
          {keys.map((key, index) => (
            <span key={key} className="json-object-item">
              <span>{nextSpacing}</span>
              <span className="json-key">
                {'"'}
                {key}
                {'"'}
              </span>
              <span className="json-colon">: </span>
              <JsonFormatter data={obj[key]} indent={currentIndent + 1} />
              {index < keys.length - 1 && <span className="json-comma">,</span>}
              <br />
            </span>
          ))}
          <span>
            {spacing}
            {'}'}
          </span>
        </span>
      )
    }

    return <span>{String(obj)}</span>
  }

  return <pre className="json-pre">{formatJson(data, indent)}</pre>
}

export function AuditLogDetailModal({ detail, onClose }) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const before = detail?.before
  const after = detail?.after
  const hasBefore = before !== undefined && before !== null
  const hasAfter = after !== undefined && after !== null

  return (
    <div
      className="auditLogModalBackdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className="auditLogModalContainer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auditLogModalTitle"
      >
        <header className="auditLogModalHeader">
          <h2 id="auditLogModalTitle" className="auditLogModalTitle">
            Detalle de auditoría
          </h2>
          <button
            type="button"
            className="auditLogModalClose"
            onClick={onClose}
            aria-label="Cerrar"
          >
            ×
          </button>
        </header>

        <div className="auditLogModalBody">
          {hasBefore && (
            <section className="auditLogSection">
              <h3 className="auditLogSectionTitle before">
                <span className="auditLogSectionIcon before" aria-hidden="true" />
                Antes
              </h3>
              <div className="auditLogJsonContainer">
                <JsonFormatter data={before} />
              </div>
            </section>
          )}

          {hasAfter && (
            <section className="auditLogSection">
              <h3 className="auditLogSectionTitle after">
                <span className="auditLogSectionIcon after" aria-hidden="true" />
                Después
              </h3>
              <div className="auditLogJsonContainer">
                <JsonFormatter data={after} />
              </div>
            </section>
          )}

          {!hasBefore && !hasAfter && <p className="auditLogEmpty">No hay detalles disponibles</p>}
        </div>

        <footer className="auditLogModalFooter">
          <Button type="button" variant="primary" onClick={onClose}>
            Cerrar
          </Button>
        </footer>
      </div>
    </div>
  )
}
