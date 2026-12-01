# Componentes — Atomic Design

Estructura de UI basada en la metodología [Atomic Design](https://atomicdesign.bradfrost.com/) de Brad Frost, organizada en carpetas modulares por componente.

## Organización por Carpetas

Cada componente se aloja en su propia carpeta que agrupa su lógica JSX y sus estilos CSS dedicados. No se usan archivos barril `index.js`: las importaciones apuntan directamente al archivo del componente.

```
components/
├── atoms/
│   ├── Badge/Badge.jsx
│   ├── Button/Button.jsx
│   └── Icon/Icon.jsx
├── molecules/
│   ├── BenefitBalanceRow/BenefitBalanceRow.jsx
│   ├── BenefitCard/BenefitCard.jsx
│   ├── DepartmentCard/DepartmentCard.jsx
│   ├── FilterTabs/FilterTabs.jsx
│   ├── MonthSelector/MonthSelector.jsx
│   └── ProgressBar/ProgressBar.jsx
├── organisms/
│   ├── AdminSidebar/AdminSidebar.jsx
│   ├── BenefitFormModal/BenefitFormModal.jsx
│   ├── BenefitsCatalogSection/BenefitsCatalogSection.jsx
│   ├── BenefitTotalsSummary/BenefitTotalsSummary.jsx
│   ├── DeactivateConfirmModal/DeactivateConfirmModal.jsx
│   ├── DepartmentBudgetModal/DepartmentBudgetModal.jsx
│   ├── DepartmentBudgetsTable/DepartmentBudgetsTable.jsx
│   ├── DepartmentFormModal/DepartmentFormModal.jsx
│   ├── EmployeeBalanceSummary/EmployeeBalanceSummary.jsx
│   ├── EmployeeFormModal/EmployeeFormModal.jsx
│   ├── EmployeeSidebar/EmployeeSidebar.jsx
│   ├── GlobalBudgetModal/GlobalBudgetModal.jsx
│   ├── GlobalBudgetSummary/GlobalBudgetSummary.jsx
│   ├── GroupsSection/GroupsSection.jsx
│   ├── PackageBalanceCard/PackageBalanceCard.jsx
│   ├── PackageFormModal/PackageFormModal.jsx
│   └── PackagesSection/PackagesSection.jsx
└── templates/
    ├── AdminLayout/AdminLayout.jsx
    └── EmployeeLayout/EmployeeLayout.jsx
```

## Niveles

| Nivel         | Carpeta      | Descripción                                                    | Componentes actuales                                                                                                                                                                                                                                                                                                                                                                 |
| ------------- | ------------ | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Atoms**     | `atoms/`     | Bloques indivisibles sin dependencias internas.                | `Badge`, `Button`, `Icon`                                                                                                                                                                                                                                                                                                                                                            |
| **Molecules** | `molecules/` | Combinación simple de átomos con un propósito visual concreto. | `BenefitBalanceRow`, `BenefitCard`, `DepartmentCard`, `FilterTabs`, `MonthSelector`, `ProgressBar`                                                                                                                                                                                                                                                                                   |
| **Organisms** | `organisms/` | Secciones complejas con interacción y lógica de estado.        | `AdminSidebar`, `BenefitFormModal`, `BenefitsCatalogSection`, `BenefitTotalsSummary`, `DeactivateConfirmModal`, `DepartmentBudgetModal`, `DepartmentBudgetsTable`, `DepartmentFormModal`, `EmployeeBalanceSummary`, `EmployeeFormModal`, `EmployeeSidebar`, `GlobalBudgetModal`, `GlobalBudgetSummary`, `GroupsSection`, `PackageBalanceCard`, `PackageFormModal`, `PackagesSection` |
| **Templates** | `templates/` | Layouts estructurales sin datos de negocio.                    | `AdminLayout`, `EmployeeLayout`                                                                                                                                                                                                                                                                                                                                                      |
| **Pages**     | `pages/`     | Páginas enlazadas al router que orquestan datos y secciones.   | `BenefitsCatalogPage`, `BudgetsPage`, `EmployeeHomePage`, `EmployeePackagesPage`, `EmployeesPage`, `GroupsPage`, `Login`, `Profile`, `PlaceholderPage`                                                                                                                                                                                                                               |

## Reglas

1. **Separación estricta de JSX y CSS:** Cada componente tiene su archivo `.jsx` y su archivo `.css` separado sin estilos en línea.
2. **Nomenclatura:** Clases CSS, variables y funciones en `camelCase`. Componentes en `PascalCase`. Identificadores en inglés y textos visibles al usuario en español.
3. **Jerarquía:** Los átomos no importan otros componentes. Las moléculas solo importan átomos. Los organismos importan moléculas y átomos. Las páginas orquestan organismos y servicios API.
4. **Importaciones directas:** Se importa el archivo del componente (`.../Button/Button`) en lugar de un barril `index.js`.
