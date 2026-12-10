import { beforeEach, describe, expect, it, vi } from 'vitest'
import { downloadExpensesCsv, getDashboard } from './dashboardService'
import { request, requestBlob } from './http'

vi.mock('./http', () => ({
  request: vi.fn(),
  requestBlob: vi.fn(),
}))

const apiDashboard = {
  period: '2026-12-01',
  has_budget: true,
  employees: { with_package: 7, total: 8 },
  budget: { global_amount: '75000.00', groups_count: 4 },
  departments: [
    {
      department_id: 1,
      department_name: 'Ventas',
      currency: 'EUR',
      allocated_amount: '2000.00',
      consumed_amount: '140.00',
    },
  ],
  assigned: { amount: '24360.00', percent_of_budget: 32.48 },
  consumed: {
    amount: '817.00',
    approved_amount: '700.00',
    pending_amount: '117.00',
    pending_count: 4,
  },
  by_benefit: [{ benefit_id: 1, benefit_name: 'Comida', amount: '140.00' }],
  pending: [
    {
      expense_id: 9,
      description: 'Honest Greens',
      employee_name: 'Lucía Ferrer',
      benefit_name: 'Comida',
      amount: '38.50',
      expense_date: '2026-11-12',
    },
  ],
  pending_total_count: 4,
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe('getDashboard', () => {
  it('pide el dashboard del periodo indicado', async () => {
    request.mockResolvedValue(apiDashboard)

    await getDashboard('2026-12-01')

    expect(request).toHaveBeenCalledWith('/dashboard?period=2026-12-01')
  })

  it('sin periodo no añade query', async () => {
    request.mockResolvedValue(apiDashboard)

    await getDashboard()

    expect(request).toHaveBeenCalledWith('/dashboard')
  })

  it('convierte la respuesta a camelCase y los importes a número', async () => {
    request.mockResolvedValue(apiDashboard)

    const dashboard = await getDashboard('2026-12-01')

    expect(dashboard).toEqual({
      period: '2026-12-01',
      hasBudget: true,
      employees: { withPackage: 7, total: 8 },
      budget: { globalAmount: 75000, groupsCount: 4 },
      departments: [
        {
          departmentId: 1,
          departmentName: 'Ventas',
          currency: 'EUR',
          allocatedAmount: 2000,
          consumedAmount: 140,
        },
      ],
      assigned: { amount: 24360, percentOfBudget: 32.48 },
      consumed: { amount: 817, approvedAmount: 700, pendingAmount: 117, pendingCount: 4 },
      byBenefit: [{ benefitId: 1, benefitName: 'Comida', amount: 140 }],
      pending: [
        {
          expenseId: 9,
          description: 'Honest Greens',
          employeeName: 'Lucía Ferrer',
          benefitName: 'Comida',
          amount: 38.5,
          expenseDate: '2026-11-12',
        },
      ],
      pendingTotalCount: 4,
    })
  })

  it('devuelve listas vacías si el backend no envía listas', async () => {
    request.mockResolvedValue({ period: '2026-12-01', has_budget: false })

    const dashboard = await getDashboard('2026-12-01')

    expect(dashboard.hasBudget).toBe(false)
    expect(dashboard.departments).toEqual([])
    expect(dashboard.byBenefit).toEqual([])
    expect(dashboard.pending).toEqual([])
    expect(dashboard.budget).toEqual({ globalAmount: 0, groupsCount: 0 })
  })
})

describe('downloadExpensesCsv', () => {
  it('pide la exportación del periodo y devuelve el binario', async () => {
    const blob = new Blob(['id;importe'])
    requestBlob.mockResolvedValue(blob)

    const result = await downloadExpensesCsv('2026-12-01')

    expect(requestBlob).toHaveBeenCalledWith('/dashboard/expenses/export?period=2026-12-01')
    expect(result).toBe(blob)
  })
})
