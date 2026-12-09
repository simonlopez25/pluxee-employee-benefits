import { AdminLayout } from '../../components/templates/AdminLayout/AdminLayout'
import './PlaceholderPage.css'

export function PlaceholderPage({ title, description, layout }) {
  const Layout = layout === undefined ? AdminLayout : layout
  const content = (
    <div className="placeholderPageContainer">
      <header className="placeholderPageHeader">
        <h1 className="placeholderPageTitle">{title}</h1>
        <p className="placeholderPageSubtitle">{description}</p>
      </header>

      <div className="placeholderPageContent">
        <div className="placeholderPageCard">
          <h2 className="placeholderCardHeading">Módulo en construcción</h2>
          <p className="placeholderCardText">
            Esta sección formará parte de las siguientes subtareas del proyecto.
          </p>
        </div>
      </div>
    </div>
  )

  return Layout ? (
    <Layout>{content}</Layout>
  ) : (
    <div className="placeholderPageStandalone">{content}</div>
  )
}
