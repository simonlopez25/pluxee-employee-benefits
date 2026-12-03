import { Icon } from '../../atoms/Icon/Icon'
import './DataTable.css'

export function DataTable({
  columns,
  data,
  isLoading,
  emptyMessage = 'No hay datos disponibles',
  onRowClick,
  rowKey = 'id',
  className = '',
}) {
  if (isLoading) {
    return (
      <div className="dataTableSkeleton">
        <div className="skeletonTableHeader" />
        {[...Array(5)].map((_, i) => (
          <div key={i} className="skeletonTableRow" />
        ))}
      </div>
    )
  }

  if (!data.length) {
    return (
      <div className="dataTableEmpty">
        <Icon name="info" size={48} className="dataTableEmptyIcon" />
        <p className="dataTableEmptyText">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className={`dataTableWrapper ${className}`}>
      <table className="dataTable">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} className="dataTableCell" style={{ width: col.width }}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr
              key={row[rowKey]}
              className={`dataTableRow ${onRowClick ? 'dataTableRowClickable' : ''}`}
              onClick={() => onRowClick?.(row)}
            >
              {columns.map((col) => (
                <td key={col.key} className="dataTableCell">
                  {col.render ? col.render(row[col.key], row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
