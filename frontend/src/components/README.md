# Componentes — Atomic Design

Estructura de UI basada en la metodología [Atomic Design](https://atomicdesign.bradfrost.com/) de Brad Frost, organizada en carpetas modulares por componente.

## Organización por Carpetas

Cada componente se aloja en su propia carpeta que agrupa su lógica JSX y sus estilos CSS dedicados (los tests, cuando aplica, van junto al componente):

```
components/
├── ChangePasswordForm/
│   ├── ChangePasswordForm.jsx
│   └── changePasswordForm.css
├── PasswordChangeGuard.jsx
├── ProtectedRoute.jsx
├── README.md
├── atoms/
│   ├── Badge/
│   │   ├── Badge.jsx
│   │   └── Badge.css
│   ├── Button/
│   │   ├── Button.jsx
│   │   └── Button.css
│   └── Icon/
│       ├── Icon.jsx
│       └── Icon.css
├── molecules/
│   ├── BenefitBalanceRow/
│   │   ├── BenefitBalanceRow.jsx
│   │   └── BenefitBalanceRow.css
│   ├── BenefitCard/
│   │   ├── BenefitCard.jsx
│   │   └── BenefitCard.css
│   ├── CustomSelect/
│   │   ├── CustomSelect.jsx
│   │   └── CustomSelect.css
│   ├── DepartmentCard/
│   │   ├── DepartmentCard.jsx
│   │   ├── DepartmentCard.css
│   │   └── departmentCardFormatters.js
│   ├── FilterTabs/
│   │   ├── FilterTabs.jsx
│   │   └── FilterTabs.css
│   ├── MonthSelector/
│   │   ├── MonthSelector.jsx
│   │   └── MonthSelector.css
│   └── ProgressBar/
│       ├── ProgressBar.jsx
│       └── ProgressBar.css
├── organisms/
│   ├── AdminSidebar/
│   │   ├── AdminSidebar.jsx
│   │   └── AdminSidebar.css
│   ├── BenefitFormModal/
│   │   ├── BenefitFormModal.jsx
│   │   └── BenefitFormModal.css
│   ├── BenefitsCatalogSection/
│   │   ├── BenefitsCatalogSection.jsx
│   │   └── BenefitsCatalogSection.css
│   ├── BenefitTotalsSummary/
│   │   ├── BenefitTotalsSummary.jsx
│   │   └── BenefitTotalsSummary.css
│   ├── DeactivateConfirmModal/
│   │   ├── DeactivateConfirmModal.jsx
│   │   └── DeactivateConfirmModal.css
│   ├── DepartmentBudgetModal/
│   │   ├── DepartmentBudgetModal.jsx
│   │   └── DepartmentBudgetModal.css
│   ├── DepartmentBudgetsTable/
│   │   ├── DepartmentBudgetsTable.jsx
│   │   └── DepartmentBudgetsTable.css
│   ├── DepartmentFormModal/
│   │   ├── DepartmentFormModal.jsx
│   │   └── DepartmentFormModal.css
│   ├── EmployeeBalanceSummary/
│   │   ├── EmployeeBalanceSummary.jsx
│   │   └── EmployeeBalanceSummary.css
│   ├── EmployeeFormModal/
│   │   ├── EmployeeFormModal.jsx
│   │   ├── EmployeeFormModal.css
│   │   ├── EmployeeFormValidation.js
│   │   ├── EmployeeCreateFields.jsx
│   │   ├── EmployeeDepartmentField.jsx
│   │   ├── EmployeeEditFields.jsx
│   │   ├── EmployeeFormDialogContent.jsx
│   │   ├── EmployeeFormFields.jsx
│   │   ├── EmployeeModalFooter.jsx
│   │   └── EmployeeModalHeader.jsx
│   ├── EmployeeSidebar/
│   │   ├── EmployeeSidebar.jsx
│   │   └── EmployeeSidebar.css
│   ├── GlobalBudgetModal/
│   │   ├── GlobalBudgetModal.jsx
│   │   └── GlobalBudgetModal.css
│   ├── GlobalBudgetSummary/
│   │   ├── GlobalBudgetSummary.jsx
│   │   └── GlobalBudgetSummary.css
│   ├── GroupsSection/
│   │   ├── GroupsSection.jsx
│   │   └── GroupsSection.css
│   ├── PackageBalanceCard/
│   │   ├── PackageBalanceCard.jsx
│   │   └── PackageBalanceCard.css
│   ├── PackageFormModal/
│   │   ├── PackageFormModal.jsx
│   │   └── PackageFormModal.css
 │   └── PackagesSection/
 │       ├── PackagesSection.jsx
 │       └── PackagesSection.css
 │   ├── AuditLogDetailModal/
 │   │   ├── AuditLogDetailModal.jsx
 │   │   └── AuditLogDetailModal.css
 │   ├── ReceiptViewerModal/
 │   │   ├── ReceiptViewerModal.jsx
 │   │   └── ReceiptViewerModal.css
 │   └── RejectExpenseModal/
 │       ├── RejectExpenseModal.jsx
 │       └── RejectExpenseModal.css
 └── templates/
    ├── AdminLayout/
    │   ├── AdminLayout.jsx
    │   └── AdminLayout.css
    └── EmployeeLayout/
        ├── EmployeeLayout.jsx
        └── EmployeeLayout.css
```

## Niveles

| Nivel                 | Carpeta       | Descripción                                                    | Componentes actuales                                                                                                                                                                                                                                                                                                                                                                 |
| --------------------- | ------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Atoms**             | `atoms/`      | Bloques indivisibles sin dependencias internas.                | `Badge`, `Button`, `Icon`                                                                                                                                                                                                                                                                                                                                                            |
| **Molecules**         | `molecules/`  | Combinación simple de átomos con un propósito visual concreto. | `BenefitBalanceRow`, `BenefitCard`, `DepartmentCard`, `FilterTabs`, `MonthSelector`, `ProgressBar`                                                                                                                                                                                                                                                                                   |
| **Organisms**         | `organisms/`  | Secciones complejas con interacción y lógica de estado.        | `AdminSidebar`, `AuditLogDetailModal`, `BenefitFormModal`, `BenefitsCatalogSection`, `BenefitTotalsSummary`, `DeactivateConfirmModal`, `DepartmentBudgetModal`, `DepartmentBudgetsTable`, `DepartmentFormModal`, `EmployeeBalanceSummary`, `EmployeeFormModal`, `EmployeeSidebar`, `GlobalBudgetModal`, `GlobalBudgetSummary`, `GroupsSection`, `PackageBalanceCard`, `PackageFormModal`, `PackagesSection`, `ReceiptViewerModal`, `RejectExpenseModal` |
| **Templates**         | `templates/`  | Layouts estructurales sin datos de negocio.                    | `AdminLayout`, `EmployeeLayout`                                                                                                                                                                                                                                                                                                                                                      |
| **Components (raíz)** | `components/` | Componentes de nivel raíz, sin carpeta propia.                 | `ChangePasswordForm`, `PasswordChangeGuard`, `ProtectedRoute`                                                                                                                                                                                                                                                                                                                        |
| **Pages**             | `pages/`      | Páginas enlazadas al router que orquestan datos y secciones.   | `BenefitsCatalogPage`, `BudgetsPage`, `EmployeeHomePage`, `EmployeePackagesPage`, `EmployeesPage`, `GroupsPage`, `Login`, `PlaceholderPage`, `Profile`                                                                                                                                                                                                                               |

Las páginas viven en `src/pages/` con el mismo patrón (`Página.jsx` + `Página.css` + `Página.test.jsx`). `EmployeesPage` además agrupa en su carpeta sub-componentes (`EmployeeTable`, `EmployeesHeader`, `EmployeeCardSkeleton`…) y `EmployeesPage.utils.js`, igual que `EmployeeFormModal` descompone su formulario (`EmployeeFormFields`, `EmployeeModalHeader`, `EmployeeModalFooter`…).

## Reglas

1. **Separación estricta de JSX y CSS:** el estilo vive en un archivo `.css` dedicado por componente, nunca en estilos en línea. Los componentes sin estilos propios (p. ej. `ProtectedRoute`) no llevan `.css`.
2. **Nomenclatura:** Clases CSS, variables y funciones en `camelCase`. Componentes en `PascalCase`. Identificadores en inglés y textos visibles al usuario en español.
3. **Jerarquía:** Los átomos no importan otros componentes. Las moléculas solo importan átomos. Los organismos importan moléculas y átomos. Las páginas orquestan organismos y servicios API.
4. **Sin barriles:** no hay `index.js` de re-export en ninguna carpeta; se importa siempre la ruta completa (`../../atoms/Button/Button`).
5. **Tests colocados:** cada `.test.jsx` vive junto al componente o página que prueba.
