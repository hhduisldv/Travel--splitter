import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import Home from './pages/Home'
import Dashboard from './pages/Dashboard'
import TripDetail from './pages/TripDetail'
import Settlement from './pages/Settlement'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/trip/:id" element={<TripDetail />} />
        <Route path="/settlement/:id" element={<Settlement />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
