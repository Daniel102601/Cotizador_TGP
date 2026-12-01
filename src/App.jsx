import { Routes, Route } from "react-router-dom"
import Menu from "./pages/Menu"
import Cotizador from "./pages/cotizador"
import Nomina from "./pages/Nomina"
import Clientes from "./pages/Clientes" 
import CuentasCobro from "./pages/CuentasCobro"

function App() {
  return (
    <Routes>
      <Route path="/" element={<Menu />} />
      <Route path="/cotizador" element={<Cotizador />} />
      <Route path="/nomina" element={<Nomina />} />
      <Route path="/clientes" element={<Clientes />} /> 
      <Route path="/CuentasCobro" element={<CuentasCobro />} />
    </Routes>
  )
}

export default App

