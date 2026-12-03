import { Icon } from '../../atoms/Icon/Icon'
import './Pagination.css'

export function Pagination({ page, totalPages, onPageChange, size = 20, total = 0 }) {
  if (totalPages <= 1) return null

  const maxVisiblePages = 5
  let startPage = Math.max(1, page - Math.floor(maxVisiblePages / 2))
  let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1)

  if (endPage - startPage + 1 < maxVisiblePages) {
    startPage = Math.max(1, endPage - maxVisiblePages + 1)
  }

  const pages = []
  for (let i = startPage; i <= endPage; i++) {
    pages.push(i)
  }

  const startItem = (page - 1) * size + 1
  const endItem = Math.min(page * size, total)

  return (
    <nav className="pagination" aria-label="Paginación">
      <div className="paginationInfo">
        Mostrando {startItem} a {endItem} de {total} resultados
      </div>

      <div className="paginationControls">
        <button
          type="button"
          className="paginationBtn"
          onClick={() => onPageChange(1)}
          disabled={page === 1}
          aria-label="Primera página"
        >
          <Icon name="chevronLeft" size={16} />
          <Icon name="chevronLeft" size={16} />
        </button>

        <button
          type="button"
          className="paginationBtn"
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
          aria-label="Página anterior"
        >
          <Icon name="chevronLeft" size={16} />
        </button>

        {startPage > 1 && (
          <>
            <button
              type="button"
              className="paginationBtn"
              onClick={() => onPageChange(1)}
              aria-label="Página 1"
            >
              1
            </button>
            {startPage > 2 && <span className="paginationEllipsis">…</span>}
          </>
        )}

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            className={`paginationBtn paginationPageBtn ${p === page ? 'active' : ''}`}
            onClick={() => onPageChange(p)}
            aria-label={`Página ${p}`}
            aria-current={p === page ? 'page' : undefined}
          >
            {p}
          </button>
        ))}

        {endPage < totalPages && (
          <>
            {endPage < totalPages - 1 && <span className="paginationEllipsis">…</span>}
            <button
              type="button"
              className="paginationBtn"
              onClick={() => onPageChange(totalPages)}
              aria-label={`Página ${totalPages}`}
            >
              {totalPages}
            </button>
          </>
        )}

        <button
          type="button"
          className="paginationBtn"
          onClick={() => onPageChange(page + 1)}
          disabled={page === totalPages}
          aria-label="Página siguiente"
        >
          <Icon name="chevronRight" size={16} />
        </button>

        <button
          type="button"
          className="paginationBtn"
          onClick={() => onPageChange(totalPages)}
          disabled={page === totalPages}
          aria-label="Última página"
        >
          <Icon name="chevronRight" size={16} />
          <Icon name="chevronRight" size={16} />
        </button>
      </div>
    </nav>
  )
}
