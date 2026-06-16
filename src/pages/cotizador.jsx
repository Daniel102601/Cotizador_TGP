import { useState, useEffect } from "react"
import jsPDF from "jspdf"
import html2pdf from "html2pdf.js"
import html2canvas from "html2canvas"
import "../cotizador.css"
import CotizacionPDF from "./CotizacionPDF.jsx"
import { supabase } from "../lib/supabase" // 👈 Importación de Supabase

function Cotizador() {
  // 🔹 Fecha automática (Formato YYYY-MM-DD local)
  const obtenerFechaLocal = () => {
    const offset = new Date().getTimezoneOffset()
    const localDate = new Date(new Date().getTime() - (offset * 60 * 1000))
    return localDate.toISOString().split('T')[0]
  }
  
  const [fecha, setFecha] = useState(obtenerFechaLocal())

  // 🔹 Cotizaciones guardadas (Ahora vienen de la nube)
  const [cotizacionesGuardadas, setCotizacionesGuardadas] = useState([])

  // 🔹 Número de cotización
  const [numeroCotizacion, setNumeroCotizacion] = useState("COT-1000")

  // 🔹 Datos cliente
  const [cliente, setCliente] = useState({
    nombre: "",
    documento: "",
    telefono: "",
    direccion: ""
  })

  // 🔹 Condiciones comerciales
  const [garantia, setGarantia] = useState("")
  const [tiempoEntrega, setTiempoEntrega] = useState("")
  const [observaciones, setObservaciones] = useState("")

  // 🔹 Opciones activables
  const [aplicarAdministracion, setAplicarAdministracion] = useState(true)
  const [aplicarImprevistos, setAplicarImprevistos] = useState(true)
  const [aplicarUtilidad, setAplicarUtilidad] = useState(true)
  const [aplicarIva, setAplicarIva] = useState(true)

  // 🔹 Items
  const [items, setItems] = useState([
    { descripcion: "", cantidad: 1, valorUnitario: 0 }
  ])

  // 🔹 Cargar cotizaciones desde Supabase al montar
  useEffect(() => {
    cargarCotizaciones()
  }, [])

  const cargarCotizaciones = async () => {
    const { data, error } = await supabase
      .from("cotizaciones")
      .select("*")
      .order("id", { ascending: true })

    if (error) {
      console.error("Error cargando cotizaciones:", error)
      return
    }

    if (data && data.length > 0) {
      // Reconstruimos el array desde el JSON guardado
      const cotizacionesFormateadas = data.map(cot => cot.datos)
      setCotizacionesGuardadas(cotizacionesFormateadas)
      
      // Calcular el siguiente número basado en el último registro
      const ultimoNumero = data[data.length - 1].numero.split("-")[1]
      setNumeroCotizacion(`COT-${parseInt(ultimoNumero) + 1}`)
    } else {
      setCotizacionesGuardadas([])
      setNumeroCotizacion("COT-1000")
    }
  }

  // 🔹 Funciones de items
  const agregarItem = () => {
    setItems([...items, { descripcion: "", cantidad: 1, valorUnitario: 0 }])
  }

  const insertarItemAbajo = (index) => {
    const nuevosItems = [...items]
    nuevosItems.splice(index + 1, 0, { descripcion: "", cantidad: 1, valorUnitario: 0 })
    setItems(nuevosItems)
  }

  const eliminarItem = (index) => {
    setItems(items.filter((_, i) => i !== index))
  }

  const actualizarItem = (index, campo, valor) => {
    const nuevosItems = [...items]
    if (campo === "cantidad" || campo === "valorUnitario") {
      valor = Number(valor)
      if (valor < 0) valor = 0
    }
    nuevosItems[index][campo] = valor
    setItems(nuevosItems)
  }

  const calcularTotalItem = (item) => item.cantidad * item.valorUnitario
  const subtotal = items.reduce((acc, item) => acc + calcularTotalItem(item), 0)

  // 🔹 Cálculos base
  const administracionBase = subtotal * 0.05
  const imprevistosBase = subtotal * 0.04
  const utilidadBase = subtotal * 0.05
  const ivaBase = utilidadBase * 0.19

  const administracion = aplicarAdministracion ? administracionBase : 0
  const imprevistos = aplicarAdministracion && aplicarImprevistos ? imprevistosBase : 0
  const utilidad = aplicarUtilidad ? utilidadBase : 0
  const iva = aplicarUtilidad && aplicarIva ? ivaBase : 0

  const totalGeneral = subtotal + administracion + imprevistos + utilidad + iva

  const formatoMoneda = (valor) =>
    valor.toLocaleString("es-CO", {
      style: "currency",
      currency: "COP",
      minimumFractionDigits: 0
    })

  // 🔹 Guardar o actualizar cotización en Supabase
  const guardarCotizacion = async () => {
    const nuevaCotizacionJson = {
      numero: numeroCotizacion, fecha, cliente, items, 
      subtotal, totalGeneral, garantia, tiempoEntrega, observaciones
    }

    // 1. Revisar si la cotización ya existe (por número)
    const { data: existe } = await supabase
      .from("cotizaciones")
      .select("id")
      .eq("numero", numeroCotizacion)
      .maybeSingle()

    let errorSupabase

    if (existe) {
      // 2. Si existe, la actualizamos
      const { error } = await supabase
        .from("cotizaciones")
        .update({
          cliente_nombre: cliente.nombre,
          total: totalGeneral,
          datos: nuevaCotizacionJson
        })
        .eq("numero", numeroCotizacion)
      errorSupabase = error
    } else {
      // 3. Si no existe, la insertamos como nueva
      const { error } = await supabase
        .from("cotizaciones")
        .insert([{
          numero: numeroCotizacion,
          cliente_nombre: cliente.nombre,
          total: totalGeneral,
          datos: nuevaCotizacionJson
        }])
      errorSupabase = error
    }

    if (errorSupabase) {
      alert("Error al guardar en la nube: " + errorSupabase.message)
    } else {
      alert("Cotización guardada correctamente en la nube ☁️✅")
      cargarCotizaciones() // Recargar la lista para actualizar la vista
    }
  }

  const generarPDF = async () => {
    const element = document.getElementById("area-pdf")

    const canvas = await html2canvas(element, {
      scale: 3,
      useCORS: true
    })

    const imgData = canvas.toDataURL("image/png")

    const pdf = new jsPDF("p", "mm", "a4")

    const pageWidth = 210
    const pageHeight = 297

    const imgWidth = pageWidth
    const imgHeight =
      (canvas.height * imgWidth) /
      canvas.width

    let heightLeft = imgHeight
    let position = 0

    pdf.addImage(
      imgData,
      "PNG",
      0,
      position,
      imgWidth,
      imgHeight
    )

    heightLeft -= pageHeight

    while (heightLeft > 0) {

      position = -(imgHeight - heightLeft)

      pdf.addPage()

      pdf.addImage(
        imgData,
        "PNG",
        0,
        position,
        imgWidth,
        imgHeight
      )

      heightLeft -= pageHeight
    }

    const nombreLimpio = cliente.nombre
      ? cliente.nombre.replace(/\s+/g, "_")
      : "Cliente"

    pdf.save(
      `${numeroCotizacion}_${nombreLimpio}.pdf`
    )
  }

  const enviarWhatsApp = async () => {
    await generarPDF() // Esto descargará el PDF en el dispositivo del usuario

    if (!cliente.telefono) {
      alert("El cliente no tiene número de teléfono")
      return
    }

    let numero = cliente.telefono.replace(/\D/g, "")

    if (!numero.startsWith("57")) {
      numero = "57" + numero
    }

    const mensaje = `Hola ${cliente.nombre}, te compartimos la cotización ${numeroCotizacion} de CONSTRUCCIONES TGP SAS. Quedamos atentos.`
    const url = `https://api.whatsapp.com/send?phone=${numero}&text=${encodeURIComponent(mensaje)}`

    window.open(url, "_blank")
  }

  // 🔹 Cargar cotización para editar
  const cargarCotizacion = (cot) => {
    setNumeroCotizacion(cot.numero)
    setFecha(cot.fecha)
    setCliente(cot.cliente)
    setItems(cot.items)
    setGarantia(cot.garantia)
    setTiempoEntrega(cot.tiempoEntrega)
    setObservaciones(cot.observaciones)
    setAplicarAdministracion(true)
    setAplicarImprevistos(true)
    setAplicarUtilidad(true)
    setAplicarIva(true)
  }

  // 🔹 Eliminar de la nube
  const eliminarCotizacion = async (numero) => {
    const confirmar = window.confirm("¿Estás seguro de eliminar esta cotización en la nube?")
    if (!confirmar) return

    const { error } = await supabase
      .from("cotizaciones")
      .delete()
      .eq("numero", numero)

    if (error) {
      alert("Error al eliminar: " + error.message)
    } else {
      cargarCotizaciones() // Recargar la lista
    }
  }

  // 🔹 Nueva cotización (resetea campos y actualiza el número basándose en la nube)
  const nuevaCotizacion = () => {
    setCliente({ nombre: "", documento: "", telefono: "", direccion: "" })
    setGarantia("")
    setTiempoEntrega("")
    setObservaciones("")
    setItems([{ descripcion: "", cantidad: 1, valorUnitario: 0 }])
    setAplicarAdministracion(true)
    setAplicarImprevistos(true)
    setAplicarUtilidad(true)
    setAplicarIva(true)
    setFecha(obtenerFechaLocal())

    if (cotizacionesGuardadas.length > 0) {
      const ultimoNumero = cotizacionesGuardadas[cotizacionesGuardadas.length - 1].numero.split("-")[1]
      setNumeroCotizacion(`COT-${parseInt(ultimoNumero) + 1}`)
    } else {
      setNumeroCotizacion("COT-1000")
    }
  }

  return (
    <div className="app-container">
      <div style={{ padding: "30px", fontFamily: "Arial" }}>
        
        {/* 🔹 Historial */}
        <hr />
        <h3>Cotizaciones Guardadas</h3>
        <ul>
          {cotizacionesGuardadas.map((cot, index) => (
            <li key={index} style={{ marginBottom: "10px" }}>
              {cot.numero} - {cot.cliente.nombre} - {formatoMoneda(cot.totalGeneral)}

              <button
                onClick={() => cargarCotizacion(cot)}
                style={{ marginLeft: "10px" }}
              >
                Editar
              </button>

              <button
                onClick={() => eliminarCotizacion(cot.numero)}
                style={{
                  marginLeft: "10px",
                  backgroundColor: "#d32f2f",
                  color: "white",
                  border: "none",
                  padding: "5px 10px",
                  borderRadius: "6px",
                  cursor: "pointer"
                }}
              >
                Eliminar
              </button>
            </li>
          ))}
        </ul>

        <hr />

        {/* Vista oculta para generar PDF */}
        <div
          id="area-pdf"
          style={{
            position: "absolute",
            left: "-9999px",
            top: 0,
            width: "800px",
            backgroundColor: "#ffffff",
            padding: "20px"
          }}
        >
          <CotizacionPDF
            numeroCotizacion={numeroCotizacion}
            fecha={fecha}
            cliente={cliente}
            items={items}
            subtotal={subtotal}
            administracion={administracion}
            imprevistos={imprevistos}
            utilidad={utilidad}
            iva={iva}
            totalGeneral={totalGeneral}
            garantia={garantia}
            tiempoEntrega={tiempoEntrega}
            observaciones={observaciones}
            formatoMoneda={formatoMoneda}
          />
        </div>

        {/* 🔹 Encabezado */}
        <h1 className="titulo">
          COTIZACIÓN - CONSTRUCCIONES TGP SAS
        </h1>
        <button className="boton" onClick={nuevaCotizacion}>
          Nueva Cotización
        </button>

        <button className="boton boton-secundario" onClick={guardarCotizacion} style={{ marginLeft: "10px" }}>
          Guardar Cotización
        </button>

        <div style={{ marginBottom: "20px", marginTop: "20px" }}>
          <label><strong>N° Cotización:</strong></label>
          <input
            type="text"
            value={numeroCotizacion}
            readOnly
            style={{ marginLeft: "10px", marginRight: "20px" }}
          />
          <label><strong>Fecha:</strong></label>
          <input
            type="date"
            value={fecha}
            readOnly
            style={{ marginLeft: "10px" }}
          />
        </div>

        {/* 🔹 Cliente */}
        <h3>Datos del Cliente</h3>
        <input
          type="text"
          placeholder="Nombre / Razón Social"
          value={cliente.nombre}
          onChange={(e) => setCliente({ ...cliente, nombre: e.target.value })}
          style={{ width: "100%", marginBottom: "10px" }}
        />
        <input
          type="text"
          placeholder="Documento / NIT"
          value={cliente.documento}
          onChange={(e) => setCliente({ ...cliente, documento: e.target.value })}
          style={{ width: "100%", marginBottom: "10px" }}
        />
        <input
          type="text"
          placeholder="Teléfono"
          value={cliente.telefono}
          onChange={(e) => setCliente({ ...cliente, telefono: e.target.value })}
          style={{ width: "100%", marginBottom: "10px" }}
        />
        <input
          type="text"
          placeholder="Dirección"
          value={cliente.direccion}
          onChange={(e) => setCliente({ ...cliente, direccion: e.target.value })}
          style={{ width: "100%", marginBottom: "20px" }}
        />

        {/* 🔹 Tabla de items */}
        <table border="1" cellPadding="8" style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th>ITEM</th>
              <th>Descripción</th>
              <th>Cant</th>
              <th>V. Unit</th>
              <th>V. Total</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <tr key={index}>
                <td style={{ textAlign: "center" }}>{index + 1}</td>
                  <td style={{ minWidth: "350px" }}>
                  <input
                    style={{
                      width: "100%",
                      padding: "10px",
                      fontSize: "15px"
                    }}
                    value={item.descripcion}
                    onChange={(e) =>
                      actualizarItem(
                        index,
                        "descripcion",
                        e.target.value
                      )
                    }
                  />
                </td>
                <td>
                  <input
                    type="number"
                    style={{ width: "60px" }}
                    value={item.cantidad}
                    onChange={(e) => actualizarItem(index, "cantidad", e.target.value)}
                  />
                </td>
               <td style={{ minWidth: "140px" }}>
                <input
                  type="number"
                  value={item.valorUnitario}
                  onChange={(e) =>
                    actualizarItem(index, "valorUnitario", e.target.value)
                  }
                  style={{
                    width: "140px",
                    minWidth: "140px",
                    padding: "8px",
                    fontSize: "16px",
                    textAlign: "right"
                  }}
                />
              </td>
                <td
                    style={{
                      minWidth: "180px",
                      textAlign: "right",
                      whiteSpace: "nowrap",
                      fontWeight: "700",
                      fontSize: "15px"
                    }}
                  >
                    {formatoMoneda(calcularTotalItem(item))}
                  </td>
                  <td
                    style={{
                      minWidth: "130px",
                      whiteSpace: "nowrap",
                      textAlign: "center"
                    }}
                  >
                  <td
                    style={{
                      minWidth: "100px",
                      textAlign: "center"
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "center",
                        gap: "5px"
                      }}
                    >
                      <button>➕</button>
                      <button>🗑️</button>
                    </div>
                  </td>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <br />
        <button className="boton-item" onClick={agregarItem}>Agregar Ítem al Final</button>

        <hr />

        <div className="resumen">
          {/* 🔹 Totales y opciones */}
          <h3>Subtotal: {formatoMoneda(subtotal)}</h3>
          {aplicarAdministracion && (
            <h4>Administración (5%): {formatoMoneda(administracion)}</h4>
          )}

          {aplicarAdministracion && aplicarImprevistos && (
            <h4>Imprevistos (4%): {formatoMoneda(imprevistos)}</h4>
          )}

          {aplicarUtilidad && (
            <h4>Utilidad (5%): {formatoMoneda(utilidad)}</h4>
          )}

          {aplicarUtilidad && aplicarIva && (
           <h4>IVA sobre utilidad (19%): {formatoMoneda(iva)}</h4>
          )}
        </div>

        <h2 className="total">
          Total General: {formatoMoneda(totalGeneral)}
        </h2>

        <div className="opciones-movil" style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "20px" }}>
          <label className={`toggle ${aplicarAdministracion ? "activo" : ""}`}>
            <input
              type="checkbox"
              checked={aplicarAdministracion}
              onChange={() => setAplicarAdministracion(!aplicarAdministracion)}
            />
            Administración 5%
          </label>

          <label className={`toggle ${aplicarImprevistos ? "activo" : ""}`}>
            <input
              type="checkbox"
              checked={aplicarImprevistos}
              onChange={() => setAplicarImprevistos(!aplicarImprevistos)}
            />
            Imprevistos 4%
          </label>

          <label className={`toggle ${aplicarUtilidad ? "activo" : ""}`}>
            <input
              type="checkbox"
              checked={aplicarUtilidad}
              onChange={() => setAplicarUtilidad(!aplicarUtilidad)}
            />
            Utilidad 5%
          </label>

          <label className={`toggle ${aplicarIva ? "activo" : ""}`}>
            <input
              type="checkbox"
              checked={aplicarIva}
              onChange={() => setAplicarIva(!aplicarIva)}
            />
            IVA 19%
          </label>
        </div>

        <hr/>

        {/* 🔹 Condiciones */}
        <h3>Condiciones Comerciales</h3>
        <p><strong>VALIDEZ:</strong> 5-6 días hábiles</p>
        <p><strong>PAGO:</strong> Efectivo o cuenta de ahorros 108 0000 7115 - Bancolombia</p>
        
        <label><strong>GARANTÍA:</strong></label>
        <textarea value={garantia} onChange={(e) => setGarantia(e.target.value)} rows="2" style={{ width: "100%", marginBottom: "10px" }} />
        
        <label><strong>TIEMPO DE ENTREGA:</strong></label>
        <textarea value={tiempoEntrega} onChange={(e) => setTiempoEntrega(e.target.value)} rows="2" style={{ width: "100%", marginBottom: "10px" }} />
        
        <label><strong>OBSERVACIONES:</strong></label>
        <textarea value={observaciones} onChange={(e) => setObservaciones(e.target.value)} rows="3" style={{ width: "100%", marginBottom: "20px" }} />

        <button type="button" className="boton-item" onClick={generarPDF} style={{ marginRight: "10px" }}>
          Descargar PDF
        </button>

        <button className="boton-item" onClick={enviarWhatsApp}>
           Enviar por WhatsApp
        </button>

      </div>
    </div>
  )
}

export default Cotizador