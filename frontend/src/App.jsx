import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { AppRoutes } from './routes'
import './styles/App.css'

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="appWrapper">
          <AppRoutes />
        </div>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
