# Componentes — Atomic Design

Estructura de UI basada en la metodología [Atomic Design](https://atomicdesign.bradfrost.com/) de Brad Frost, organizada en carpetas modulares por componente.

## Organización por Carpetas

Cada componente se aloja en su propia carpeta que agrupa su lógica JSX y sus estilos CSS dedicados:

```
components/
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
│   ├── BenefitCard/
│   │   ├── BenefitCard.jsx
│   │   └── BenefitCard.css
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
│   ├── DeactivateConfirmModal/
│   │   ├── DeactivateConfirmModal.jsx
│   │   └── DeactivateConfirmModal.css
│   ├── DepartmentBudgetModal/
│   │   ├── DepartmentBudgetModal.jsx
│   │   └── DepartmentBudgetModal.css
│   ├── DepartmentBudgetsTable/
│   │   ├── DepartmentBudgetsTable.jsx
│   │   └── DepartmentBudgetsTable.css
│   ├── EmployeeFormModal/
│   │   ├── EmployeeFormModal.jsx
│   │   └── EmployeeFormModal.css
│   ├── GlobalBudgetModal/
│   │   ├── GlobalBudgetModal.jsx
│   │   └── GlobalBudgetModal.css
│   └── GlobalBudgetSummary/
│       ├── GlobalBudgetSummary.jsx
│       └── GlobalBudgetSummary.css
└── templates/
    └── AdminLayout/
        ├── AdminLayout.jsx
        └── AdminLayout.css
```

## Niveles

| Nivel | Carpeta | Descripción | Componentes actuales |
|---|---|---|---|
| **Atoms** | `atoms/` | Bloques indivisibles sin dependencias internas. | `Badge`, `Button`, `Icon` |
| **Molecules** | `molecules/` | Combinación simple de átomos con un propósito visual concreto. | `BenefitCard`, `FilterTabs`, `MonthSelector`, `ProgressBar` |
| **Organisms** | `organisms/` | Secciones complejas con interacción y lógica de estado. | `AdminSidebar`, `BenefitFormModal`, `BenefitsCatalogSection`, `DeactivateConfirmModal`, `DepartmentBudgetModal`, `DepartmentBudgetsTable`, `EmployeeFormModal`, `GlobalBudgetModal`, `GlobalBudgetSummary` |
| **Templates** | `templates/` | Layouts estructurales sin datos de negocio. | `AdminLayout` |
| **Pages** | `pages/` | Páginas enlazadas al router que orquestan datos y secciones. | `BenefitsCatalogPage`, `BudgetsPage`, `EmployeesPage`, `PlaceholderPage` |

## Reglas

1. **Separación estricta de JSX y CSS:** Cada componente tiene su archivo `.jsx` y su archivo `.css` separado sin estilos en línea.
2. **Nomenclatura:** Clases CSS, variables y funciones en `camelCase`. Componentes en `PascalCase`. Identificadores en inglés y textos visibles al usuario en español.
3. **Jerarquía:** Los átomos no importan otros componentes. Las moléculas solo importan átomos. Los organismos importan moléculas y átomos. Las páginas orquestan organismos y servicios API.
