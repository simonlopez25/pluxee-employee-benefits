export const mergeDepartmentsWithBudgets = (departmentsList, monthlyBudgetsData) => {
  const budgetItems = Array.isArray(monthlyBudgetsData?.departments)
    ? monthlyBudgetsData.departments
    : []

  const budgetByDepartmentId = new Map()
  for (const item of budgetItems) {
    const deptId = item.department_id
    if (deptId !== undefined && deptId !== null) {
      budgetByDepartmentId.set(Number(deptId), item)
    }
  }

  return Array.isArray(departmentsList)
    ? departmentsList.map((dept) => ({
        ...dept,
        monthlyBudget: budgetByDepartmentId.get(Number(dept.id)) ?? null,
      }))
    : []
}
