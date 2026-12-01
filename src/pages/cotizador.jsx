import { useState, useEffect, useRef, useCallback } from "react"
import jsPDF from "jspdf"
import html2canvas from "html2canvas"
import "./cotizador.css"
import CotizacionPDF from "./CotizacionPDF.jsx"
import { supabase } from "../lib/supabase"
import logoTGP from "../assets/logo1.png"

function Cotizador() {
  const obtenerFechaLocal = () => {
    const offset = new Date().getTimezoneOffset()
    const localDate = new Date(Date.now() - offset * 60 * 1000)
    return localDate.toISOString().split("T")[0]
  }

  const [fecha, setFecha] = useState(obtenerFechaLocal())
  const [cotizacionesGuardadas, setCotizacionesGuardadas] = useState([])
  const [numeroCotizacion, setNumeroCotizacion] = useState("COT-1000")
  const [cliente, setCliente] = useState({
    nombre: "",
    documento: "",
    telefono: "",
    direccion: ""
  })

  const [garantia, setGarantia] = useState("")
  const [tiempoEntrega, setTiempoEntrega] = useState("")
  const [observaciones, setObservaciones] = useState("")

  const [aplicarAdministracion, setAplicarAdministracion] = useState(true)
  const [aplicarImprevistos, setAplicarImprevistos] = useState(true)
  const [aplicarUtilidad, setAplicarUtilidad] = useState(true)
  const [aplicarIva, setAplicarIva] = useState(true)

  const [items, setItems] = useState([
    { descripcion: "", cantidad: 1, valorUnitario: 0 }
  ])

  const [estadoAutoguardado, setEstadoAutoguardado] = useState("Sin cambios")
  const [cargandoInicial, setCargandoInicial] = useState(true)
  const guardadoEnCurso = useRef(false)
  const ultimaFirmaGuardada = useRef("")
  const numeroActualRef = useRef(numeroCotizacion)

  useEffect(() => {
    numeroActualRef.current = numeroCotizacion
  }, [numeroCotizacion])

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
      setEstadoAutoguardado("No se pudo cargar el historial")
      setCargandoInicial(false)
      return
    }

    const cotizacionesFormateadas = (data || [])
      .map((cot) => cot.datos)
      .filter(Boolean)

    setCotizacionesGuardadas(cotizacionesFormateadas)

    if (data && data.length > 0) {
      const numeros = data
        .map((cot) => Number(String(cot.numero || "").split("-")[1]))
        .filter(Number.isFinite)
      const siguiente = Math.max(999, ...numeros) + 1
      setNumeroCotizacion(`COT-${siguiente}`)
    } else {
      setNumeroCotizacion("COT-1000")
    }

    setCargandoInicial(false)
  }

  const agregarItem = () => {
    setItems((actuales) => [
      ...actuales,
      { descripcion: "", cantidad: 1, valorUnitario: 0 }
    ])
  }

  const insertarItemAbajo = (index) => {
    setItems((actuales) => {
      const nuevos = [...actuales]
      nuevos.splice(index + 1, 0, {
        descripcion: "",
        cantidad: 1,
        valorUnitario: 0
      })
      return nuevos
    })
  }

  const eliminarItem = (index) => {
    setItems((actuales) => {
      if (actuales.length === 1) {
        return [{ descripcion: "", cantidad: 1, valorUnitario: 0 }]
      }
      return actuales.filter((_, i) => i !== index)
    })
  }

  const actualizarItem = (index, campo, valor) => {
    setItems((actuales) =>
      actuales.map((item, i) => {
        if (i !== index) return item
        if (campo === "cantidad" || campo === "valorUnitario") {
          const numero = Math.max(0, Number(valor) || 0)
          return { ...item, [campo]: numero }
        }
        return { ...item, [campo]: valor }
      })
    )
  }

  const calcularTotalItem = (item) =>
    (Number(item.cantidad) || 0) * (Number(item.valorUnitario) || 0)

  const subtotal = items.reduce(
    (acc, item) => acc + calcularTotalItem(item),
    0
  )

  const administracionBase = subtotal * 0.05
  const imprevistosBase = subtotal * 0.04
  const utilidadBase = subtotal * 0.05
  const ivaBase = utilidadBase * 0.19

  const administracion = aplicarAdministracion ? administracionBase : 0
  const imprevistos =
    aplicarAdministracion && aplicarImprevistos ? imprevistosBase : 0
  const utilidad = aplicarUtilidad ? utilidadBase : 0
  const iva = aplicarUtilidad && aplicarIva ? ivaBase : 0

  const totalGeneral =
    subtotal + administracion + imprevistos + utilidad + iva

  const formatoMoneda = (valor) =>
    (Number(valor) || 0).toLocaleString("es-CO", {
      style: "currency",
      currency: "COP",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    })

  const construirDatosCotizacion = useCallback(() => ({
    numero: numeroCotizacion,
    fecha,
    cliente,
    items,
    subtotal,
    administracion,
    imprevistos,
    utilidad,
    iva,
    totalGeneral,
    garantia,
    tiempoEntrega,
    observaciones,
    aplicarAdministracion,
    aplicarImprevistos,
    aplicarUtilidad,
    aplicarIva
  }), [
    numeroCotizacion,
    fecha,
    cliente,
    items,
    subtotal,
    administracion,
    imprevistos,
    utilidad,
    iva,
    totalGeneral,
    garantia,
    tiempoEntrega,
    observaciones,
    aplicarAdministracion,
    aplicarImprevistos,
    aplicarUtilidad,
    aplicarIva
  ])

  // Guarda o actualiza usando el número de cotización como identificador.
  // En modo silencioso no muestra alertas ni vuelve a consultar el historial.
  const guardarCotizacion = async (silencioso = false) => {
    if (guardadoEnCurso.current) return false

    const datosCotizacion = construirDatosCotizacion()
    const firma = JSON.stringify(datosCotizacion)

    guardadoEnCurso.current = true
    if (silencioso) setEstadoAutoguardado("Guardando...")

    try {
      const { data: existente, error: errorConsulta } = await supabase
        .from("cotizaciones")
        .select("id")
        .eq("numero", numeroCotizacion)
        .maybeSingle()

      if (errorConsulta) throw errorConsulta

      let resultado

      if (existente) {
        resultado = await supabase
          .from("cotizaciones")
          .update({
            cliente_nombre: cliente.nombre,
            total: totalGeneral,
            datos: datosCotizacion
          })
          .eq("numero", numeroCotizacion)
      } else {
        resultado = await supabase
          .from("cotizaciones")
          .insert([{
            numero: numeroCotizacion,
            cliente_nombre: cliente.nombre,
            total: totalGeneral,
            datos: datosCotizacion
          }])
      }

      if (resultado.error) throw resultado.error

      ultimaFirmaGuardada.current = firma

      setCotizacionesGuardadas((actuales) => {
        const indice = actuales.findIndex(
          (cot) => cot.numero === numeroCotizacion
        )
        if (indice >= 0) {
          const copia = [...actuales]
          copia[indice] = datosCotizacion
          return copia
        }
        return [...actuales, datosCotizacion]
      })

      setEstadoAutoguardado(
        silencioso ? "Guardado automáticamente" : "Guardado"
      )

      if (!silencioso) {
        alert("Cotización guardada correctamente en Supabase.")
      }

      return true
    } catch (error) {
      console.error("Error guardando cotización:", error)
      setEstadoAutoguardado("Error al guardar")
      if (!silencioso) {
        alert("Error al guardar en la nube: " + error.message)
      }
      return false
    } finally {
      guardadoEnCurso.current = false
    }
  }

  // Autoguardado: espera 1,5 segundos después del último cambio.
  useEffect(() => {
    if (cargandoInicial) return

    const tieneContenido =
      cliente.nombre.trim() !== "" ||
      cliente.documento.trim() !== "" ||
      cliente.telefono.trim() !== "" ||
      cliente.direccion.trim() !== "" ||
      items.some(
        (item) =>
          item.descripcion.trim() !== "" ||
          Number(item.valorUnitario) > 0
      ) ||
      garantia.trim() !== "" ||
      tiempoEntrega.trim() !== "" ||
      observaciones.trim() !== ""

    if (!tieneContenido) {
      setEstadoAutoguardado("Sin cambios")
      return
    }

    const firmaActual = JSON.stringify(construirDatosCotizacion())
    if (firmaActual === ultimaFirmaGuardada.current) return

    setEstadoAutoguardado("Cambios pendientes")

    const temporizador = setTimeout(() => {
      guardarCotizacion(true)
    }, 1500)

    return () => clearTimeout(temporizador)
  }, [
    cargandoInicial,
    numeroCotizacion,
    fecha,
    cliente,
    items,
    garantia,
    tiempoEntrega,
    observaciones,
    aplicarAdministracion,
    aplicarImprevistos,
    aplicarUtilidad,
    aplicarIva
  ])

  const generarPDF = async () => {
    const element = document.getElementById("area-pdf")
    if (!element) return

    try {
      const canvas = await html2canvas(element, {
        scale: 3,
        useCORS: true,
        backgroundColor: "#ffffff"
      })

      const imgData = canvas.toDataURL("image/png")
      const pdf = new jsPDF("p", "mm", "a4")
      const pageWidth = 210
      const pageHeight = 297
      const imgHeight = (canvas.height * pageWidth) / canvas.width

      let heightLeft = imgHeight
      let position = 0

      pdf.addImage(imgData, "PNG", 0, position, pageWidth, imgHeight)
      heightLeft -= pageHeight

      while (heightLeft > 0) {
        position = -(imgHeight - heightLeft)
        pdf.addPage()
        pdf.addImage(imgData, "PNG", 0, position, pageWidth, imgHeight)
        heightLeft -= pageHeight
      }

      const nombreLimpio = cliente.nombre
        ? cliente.nombre.trim().replace(/\s+/g, "_")
        : "Cliente"

      pdf.save(`${numeroCotizacion}_${nombreLimpio}.pdf`)
    } catch (error) {
      console.error("Error generando PDF:", error)
      alert("No fue posible generar el PDF.")
    }
  }

  const enviarWhatsApp = async () => {
    if (!cliente.telefono) {
      alert("El cliente no tiene número de teléfono.")
      return
    }

    // Asegurar que la cotización esté guardada antes de compartirla.
    const guardado = await guardarCotizacion(true)
    if (!guardado) {
      alert("No se pudo guardar la cotización. Verifica tu conexión e inténtalo nuevamente.")
      return
    }

    await generarPDF()

    let numero = cliente.telefono.replace(/\D/g, "")
    if (!numero.startsWith("57")) numero = "57" + numero

    const mensaje = `Hola ${cliente.nombre}, te compartimos la cotización ${numeroCotizacion} de CONSTRUCCIONES TGP SAS. Quedamos atentos.`
    const url = `https://api.whatsapp.com/send?phone=${numero}&text=${encodeURIComponent(mensaje)}`
    window.open(url, "_blank", "noopener,noreferrer")
  }

  const cargarCotizacion = (cot) => {
    setNumeroCotizacion(cot.numero)
    setFecha(cot.fecha || obtenerFechaLocal())
    setCliente(cot.cliente || {
      nombre: "",
      documento: "",
      telefono: "",
      direccion: ""
    })
    setItems(cot.items?.length ? cot.items : [
      { descripcion: "", cantidad: 1, valorUnitario: 0 }
    ])
    setGarantia(cot.garantia || "")
    setTiempoEntrega(cot.tiempoEntrega || "")
    setObservaciones(cot.observaciones || "")
    setAplicarAdministracion(cot.aplicarAdministracion ?? true)
    setAplicarImprevistos(cot.aplicarImprevistos ?? true)
    setAplicarUtilidad(cot.aplicarUtilidad ?? true)
    setAplicarIva(cot.aplicarIva ?? true)
    ultimaFirmaGuardada.current = JSON.stringify(cot)
    setEstadoAutoguardado("Cotización cargada")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const eliminarCotizacion = async (numero) => {
    const confirmar = window.confirm(
      "¿Estás seguro de eliminar esta cotización en la nube?"
    )
    if (!confirmar) return

    const { error } = await supabase
      .from("cotizaciones")
      .delete()
      .eq("numero", numero)

    if (error) {
      alert("Error al eliminar: " + error.message)
      return
    }

    setCotizacionesGuardadas((actuales) =>
      actuales.filter((cot) => cot.numero !== numero)
    )

    if (numeroActualRef.current === numero) {
      ultimaFirmaGuardada.current = ""
      setEstadoAutoguardado("Sin cambios")
    }

    await cargarCotizaciones()
  }

  const nuevaCotizacion = () => {
    const numeros = cotizacionesGuardadas
      .map((cot) => Number(String(cot.numero || "").split("-")[1]))
      .filter(Number.isFinite)
    const siguiente = Math.max(999, ...numeros) + 1

    setNumeroCotizacion(`COT-${siguiente}`)
    setFecha(obtenerFechaLocal())
    setCliente({ nombre: "", documento: "", telefono: "", direccion: "" })
    setGarantia("")
    setTiempoEntrega("")
    setObservaciones("")
    setItems([{ descripcion: "", cantidad: 1, valorUnitario: 0 }])
    setAplicarAdministracion(true)
    setAplicarImprevistos(true)
    setAplicarUtilidad(true)
    setAplicarIva(true)
    ultimaFirmaGuardada.current = ""
    setEstadoAutoguardado("Sin cambios")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  return (
    <div className="app-container">
      <div className="cotizador-shell">

       <section className="cotizador-header">
        <div className="cotizador-header-content">
          <span className="cotizador-eyebrow">
            CONSTRUCCIONES TGP S.A.S.
          </span>

          <h1 className="titulo">Cotizador empresarial</h1>

          <p>Elaboración y administración de propuestas comerciales</p>
        </div>

        <div className="cotizador-logo-container">
          <img
            src={logoTGP}
            alt="Logo CONSTRUCCIONES TGP S.A.S."
            className="cotizador-logo"
          />
        </div>
    </section>

       <section>
        <div className="cotizador-actions">

          <button
            type="button"
            className="boton boton-secundario btn-volver-menu"
            onClick={() => window.location.href = "/"}
          >
            ← Volver al menú
          </button>

          <button
            type="button"
            className="boton boton-secundario"
            onClick={nuevaCotizacion}
          >
            + Nueva cotización
          </button>

          <button
            type="button"
            className="boton"
            onClick={() => guardarCotizacion(false)}
          >
            Guardar cotización
          </button>

        </div>
      </section>

        <div className="estado-autoguardado" aria-live="polite">
          <span className={
            estadoAutoguardado === "Guardado automáticamente" || estadoAutoguardado === "Guardado"
              ? "estado-ok"
              : estadoAutoguardado === "Error al guardar" || estadoAutoguardado === "No se pudo cargar el historial"
              ? "estado-error"
              : "estado-pendiente"
          }>●</span>
          {estadoAutoguardado}
        </div>

        <section className="form-section">
          <div className="section-heading">
            <span className="section-index">01</span>
            <div>
              <h2>Datos del cliente</h2>
              <p>Información de identificación y contacto</p>
            </div>
          </div>

          <div className="cliente-grid">
            <label className="field-group field-wide">
              <span>Nombre / Razón social</span>
              <input
                type="text"
                placeholder="Nombre del cliente o empresa"
                value={cliente.nombre}
                onChange={(e) => setCliente({ ...cliente, nombre: e.target.value })}
              />
            </label>
            <label className="field-group">
              <span>Documento / NIT</span>
              <input
                type="text"
                placeholder="Número de identificación"
                value={cliente.documento}
                onChange={(e) => setCliente({ ...cliente, documento: e.target.value })}
              />
            </label>
            <label className="field-group">
              <span>Teléfono</span>
              <input
                type="text"
                placeholder="Número de contacto"
                value={cliente.telefono}
                onChange={(e) => setCliente({ ...cliente, telefono: e.target.value })}
              />
            </label>
            <label className="field-group field-full">
              <span>Dirección</span>
              <input
                type="text"
                placeholder="Dirección del cliente o lugar de ejecución"
                value={cliente.direccion}
                onChange={(e) => setCliente({ ...cliente, direccion: e.target.value })}
              />
            </label>
          </div>
        </section>

        <section className="form-section">
          <div className="section-heading">
            <span className="section-index">02</span>
            <div>
              <h2>Detalle de la cotización</h2>
              <p>Servicios, actividades, materiales y valores</p>
            </div>
          </div>

          <div className="table-responsive">
            <table className="tabla-cotizacion">
              <thead>
                <tr>
                  <th>Ítem</th>
                  <th>Descripción</th>
                  <th>Cantidad</th>
                  <th>Valor unitario</th>
                  <th>Valor total</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => (
                  <tr key={index}>
                    <td className="item-number">{String(index + 1).padStart(2, "0")}</td>
                    <td className="descripcion-cell">
                      <input
                        type="text"
                        placeholder="Describe el servicio, material o actividad"
                        value={item.descripcion}
                        onChange={(e) => actualizarItem(index, "descripcion", e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        className="input-cantidad"
                        type="number"
                        min="0"
                        value={item.cantidad}
                        onChange={(e) => actualizarItem(index, "cantidad", e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        className="input-valor"
                        type="number"
                        min="0"
                        value={item.valorUnitario}
                        onChange={(e) => actualizarItem(index, "valorUnitario", e.target.value)}
                      />
                    </td>
                    <td className="valor-total-cell">
                      {formatoMoneda(calcularTotalItem(item))}
                    </td>
                    <td>
                      <div className="acciones-item">
                        <button
                          type="button"
                          className="accion-add"
                          title="Insertar ítem debajo"
                          onClick={() => insertarItemAbajo(index)}
                        >+</button>
                        <button
                          type="button"
                          className="accion-delete"
                          title="Eliminar ítem"
                          onClick={() => eliminarItem(index)}
                        >×</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button type="button" className="boton-agregar-item" onClick={agregarItem}>
            + Agregar ítem al final
          </button>
        </section>

        <section className="form-section costos-section">
          <div className="section-heading">
            <span className="section-index">03</span>
            <div>
              <h2>Costos y resumen económico</h2>
              <p>Configuración de porcentajes y consolidado de la propuesta</p>
            </div>
          </div>

          <div className="costos-layout">
            <div className="costos-opciones">
              <h3>Conceptos aplicables</h3>
              <label className={`toggle ${aplicarAdministracion ? "activo" : ""}`}>
                <input type="checkbox" checked={aplicarAdministracion} onChange={() => setAplicarAdministracion(!aplicarAdministracion)} />
                <span>Administración</span><strong>5%</strong>
              </label>
              <label className={`toggle ${aplicarImprevistos ? "activo" : ""}`}>
                <input type="checkbox" checked={aplicarImprevistos} onChange={() => setAplicarImprevistos(!aplicarImprevistos)} />
                <span>Imprevistos</span><strong>4%</strong>
              </label>
              <label className={`toggle ${aplicarUtilidad ? "activo" : ""}`}>
                <input type="checkbox" checked={aplicarUtilidad} onChange={() => setAplicarUtilidad(!aplicarUtilidad)} />
                <span>Utilidad</span><strong>5%</strong>
              </label>
              <label className={`toggle ${aplicarIva ? "activo" : ""}`}>
                <input type="checkbox" checked={aplicarIva} onChange={() => setAplicarIva(!aplicarIva)} />
                <span>IVA sobre utilidad</span><strong>19%</strong>
              </label>
              <p className="nota-costos">Los porcentajes se calculan sobre las bases configuradas en el cotizador.</p>
            </div>

            <div className="resumen">
              <div className="resumen-linea">
                <span>Subtotal</span><strong>{formatoMoneda(subtotal)}</strong>
              </div>
              {aplicarAdministracion && (
                <div className="resumen-linea">
                  <span>Administración (5%)</span><strong>{formatoMoneda(administracion)}</strong>
                </div>
              )}
              {aplicarAdministracion && aplicarImprevistos && (
                <div className="resumen-linea">
                  <span>Imprevistos (4%)</span><strong>{formatoMoneda(imprevistos)}</strong>
                </div>
              )}
              {aplicarUtilidad && (
                <div className="resumen-linea">
                  <span>Utilidad (5%)</span><strong>{formatoMoneda(utilidad)}</strong>
                </div>
              )}
              {aplicarUtilidad && aplicarIva && (
                <div className="resumen-linea">
                  <span>IVA sobre utilidad (19%)</span><strong>{formatoMoneda(iva)}</strong>
                </div>
              )}
              <div className="resumen-total">
                <span>TOTAL GENERAL</span>
                <strong>{formatoMoneda(totalGeneral)}</strong>
              </div>
            </div>
          </div>
        </section>

        <section className="form-section">
          <div className="section-heading">
            <span className="section-index">04</span>
            <div>
              <h2>Condiciones comerciales</h2>
              <p>Información complementaria de la propuesta</p>
            </div>
          </div>

          <div className="condiciones-fijas">
            <div><strong>VALIDEZ</strong><span>5–6 días hábiles</span></div>
            <div><strong>MEDIO DE PAGO</strong><span>Efectivo o cuenta de ahorros 108 0000 7115 – Bancolombia</span></div>
          </div>

          <div className="condiciones-grid">
            <label className="field-group">
              <span>Garantía</span>
              <textarea value={garantia} onChange={(e) => setGarantia(e.target.value)} rows="3" placeholder="Especifica las condiciones de garantía" />
            </label>
            <label className="field-group">
              <span>Tiempo de entrega</span>
              <textarea value={tiempoEntrega} onChange={(e) => setTiempoEntrega(e.target.value)} rows="3" placeholder="Indica el tiempo estimado de ejecución o entrega" />
            </label>
            <label className="field-group field-full">
              <span>Observaciones</span>
              <textarea value={observaciones} onChange={(e) => setObservaciones(e.target.value)} rows="4" placeholder="Agrega aclaraciones o información adicional" />
            </label>
          </div>
        </section>

        <section className="acciones-finales">
          <div>
            <h2>Finalizar cotización</h2>
            <p>Descarga el documento o compártelo con tu cliente.</p>
          </div>
          <div className="acciones-finales-botones">
            <button type="button" className="boton boton-secundario" onClick={generarPDF}>
              Descargar PDF
            </button>
            <button type="button" className="boton" onClick={enviarWhatsApp}>
              Enviar por WhatsApp
            </button>
          </div>
        </section>

        <section className="historial-section">
          <div className="section-heading">
            <span className="section-index">05</span>
            <div>
              <h2>Historial de cotizaciones</h2>
              <p>Consulta, edita o elimina cotizaciones guardadas en Supabase</p>
            </div>
          </div>

          {cotizacionesGuardadas.length === 0 ? (
            <p className="historial-vacio">Todavía no hay cotizaciones guardadas.</p>
          ) : (
            <div className="historial-lista">
              {cotizacionesGuardadas.map((cot, index) => (
                <div className="historial-item" key={`${cot.numero}-${index}`}>
                  <div className="historial-datos">
                    <strong>{cot.numero}</strong>
                    <span>{cot.cliente?.nombre || "Cliente sin nombre"}</span>
                    <b>{formatoMoneda(cot.totalGeneral)}</b>
                  </div>
                  <div className="historial-acciones">
                    <button type="button" onClick={() => cargarCotizacion(cot)}>Editar</button>
                    <button type="button" className="historial-eliminar" onClick={() => eliminarCotizacion(cot.numero)}>Eliminar</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <footer className="cotizador-footer">
          CONSTRUCCIONES TGP S.A.S. · SISTEMA ADMINISTRATIVO
        </footer>

        {/* Vista utilizada exclusivamente para generar el PDF */}
        <div
          id="area-pdf"
          style={{
            position: "fixed",
            left: "-10000px",
            top: 0,
            width: "800px",
            backgroundColor: "#ffffff",
            padding: "20px",
            zIndex: -1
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
      </div>
    </div>
  )
}

export default Cotizador
