import { useEffect, useRef, useState } from "react"
import { supabase } from "../lib/supabase"
import SelloEstado from "../components/SelloEstado.jsx"
import html2pdf from "html2pdf.js"
import CuentaCobroPDF from "../components/CuentaCobroPDF.jsx"
import "./CuentasCobro.css"

function CuentasCobro() {
  // ================================
  // ESTADOS
  // ================================

  const [cuentas, setCuentas] = useState([])
  const [clientes, setClientes] = useState([])
  const [cuentaSeleccionada, setCuentaSeleccionada] = useState(null)
  const [detallesCuenta, setDetallesCuenta] = useState([])
  const [mostrarDetalle, setMostrarDetalle] = useState(false)
  const [cargandoDetalle, setCargandoDetalle] = useState(false)
  const [cargando, setCargando] = useState(true)
  const [mostrarModal, setMostrarModal] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [cuentaEditando, setCuentaEditando] = useState(null)

  const [busqueda, setBusqueda] = useState("")

  const [nuevaCuenta, setNuevaCuenta] = useState({
    cliente_id: "",
    fecha_emision: new Date().toISOString().split("T")[0],
    fecha_vencimiento: "",
    concepto: "",
    observaciones: "",
    retencion: 0,
  })

  const [detalles, setDetalles] = useState([
    {
      descripcion: "",
      unidad: "",
      cantidad: 1,
      valor_unitario: 0,
      valor_total: 0,
    },
  ])


  const [cuentaPDF, setCuentaPDF] = useState(null)
  const [detallesPDF, setDetallesPDF] = useState([])
  const [generandoPDF, setGenerandoPDF] = useState(false)

  const pdfRef = useRef(null)

  // ================================
  // CARGA INICIAL
  // ================================

  useEffect(() => {
    cargarDatos()
  }, [])

  // ================================
  // CARGAR CUENTAS Y CLIENTES
  // ================================

  const cargarDatos = async () => {
    setCargando(true)

    const { data: clientesData, error: clientesError } =
      await supabase
        .from("clientes")
        .select("*")
        .eq("activo", true)
        .order("nombre", { ascending: true })

    const { data: cuentasData, error: cuentasError } =
      await supabase
        .from("cuentas_cobro")
        .select(`
          *,
              clientes (
              id,
              nombre,
              documento,
              telefono,
              correo,
              direccion
            )
        `)
        .order("id", { ascending: false })

    if (clientesError) {
      console.error("Error cargando clientes:", clientesError)
    }

    if (cuentasError) {
      console.error("Error cargando cuentas:", cuentasError)
    }

    if (clientesData) {
      setClientes(clientesData)
    }

    if (cuentasData) {
      setCuentas(cuentasData)
    }

    setCargando(false)
  }


  const verCuenta = async (cuenta) => {
    setCargandoDetalle(true)
    setMostrarDetalle(true)
    setCuentaSeleccionada(cuenta)

    const { data, error } = await supabase
      .from("cuentas_cobro_detalle")
      .select("*")
      .eq("cuenta_cobro_id", cuenta.id)
      .order("orden", { ascending: true })

    if (error) {
      console.error("Error cargando detalle:", error)
      alert("No se pudo cargar el detalle de la cuenta.")
      setDetallesCuenta([])
    } else {
      setDetallesCuenta(data || [])
    }

    setCargandoDetalle(false)
  }

  // ================================
  // GENERAR PDF
  // ================================

    const generarPDF = async (cuenta) => {
    setGenerandoPDF(true)

    try {
      const { data, error } = await supabase
        .from("cuentas_cobro_detalle")
        .select("*")
        .eq("cuenta_cobro_id", cuenta.id)
        .order("orden", { ascending: true })

      if (error) throw error

      setCuentaPDF(cuenta)
      setDetallesPDF(data || [])

      setTimeout(async () => {
        if (!pdfRef.current) {
          throw new Error("No se encontró el documento para generar el PDF.")
        }

        const opciones = {
          margin: 0,
          filename: `${cuenta.numero}.pdf`,
          image: {
            type: "jpeg",
            quality: 0.98,
          },
          html2canvas: {
            scale: 2,
            useCORS: true,
            logging: false,
          },
          jsPDF: {
            unit: "mm",
            format: "a4",
            orientation: "portrait",
          },
        }

        await html2pdf()
          .set(opciones)
          .from(pdfRef.current)
          .save()

        setCuentaPDF(null)
        setDetallesPDF([])
        setGenerandoPDF(false)
      }, 500)
    } catch (error) {
      console.error("Error generando PDF:", error)
      alert("No fue posible generar el PDF.")
      setGenerandoPDF(false)
    }
  }

  // ================================
  // EDITAR CUENTA
  // ================================

    const editarCuenta = async (cuenta) => {
      setCargandoDetalle(true)

      try {
        const { data, error } = await supabase
          .from("cuentas_cobro_detalle")
          .select("*")
          .eq("cuenta_cobro_id", cuenta.id)
          .order("orden", { ascending: true })

        if (error) {
          throw error
        }

        setCuentaEditando(cuenta)

        setNuevaCuenta({
          cliente_id: cuenta.cliente_id,
          fecha_emision: cuenta.fecha_emision,
          fecha_vencimiento: cuenta.fecha_vencimiento || "",
          concepto: cuenta.concepto || "",
          observaciones: cuenta.observaciones || "",
          retencion: Number(cuenta.retencion) || 0,
        })

        setDetalles(
          data.length > 0
            ? data.map((detalle) => ({
                id: detalle.id,
                descripcion: detalle.descripcion || "",
                unidad: detalle.unidad || "",
                cantidad: Number(detalle.cantidad) || 0,
                valor_unitario:
                  Number(detalle.valor_unitario) || 0,
                valor_total:
                  Number(detalle.valor_total) || 0,
              }))
            : [
                {
                  descripcion: "",
                  unidad: "",
                  cantidad: 1,
                  valor_unitario: 0,
                  valor_total: 0,
                },
              ]
        )

        setMostrarModal(true)

      } catch (error) {
        console.error("Error cargando cuenta para editar:", error)
        alert("No fue posible cargar la cuenta.")
      } finally {
        setCargandoDetalle(false)
      }
    }


    const cambiarEstado = async (cuenta, nuevoEstado) => {
        const estadosPermitidos = [
          "pendiente",
          "pagada",
          "anulada",
        ]

        if (!estadosPermitidos.includes(nuevoEstado)) {
          alert("Estado no válido.")
          return
        }

        if (
          cuenta.estado === "pagada" &&
          nuevoEstado === "anulada"
        ) {
          alert(
            "Una cuenta ya pagada no puede anularse desde este módulo."
          )
          return
        }

        const confirmacion = window.confirm(
          `¿Deseas cambiar la cuenta ${cuenta.numero} a "${nuevoEstado}"?`
        )

        if (!confirmacion) {
          return
        }

        const fechaPago =
          nuevoEstado === "pagada"
            ? new Date().toISOString().split("T")[0]
            : null

        const { data, error } = await supabase
          .from("cuentas_cobro")
          .update({
            estado: nuevoEstado,
            fecha_pago: fechaPago,
            updated_at: new Date().toISOString(),
          })
          .eq("id", cuenta.id)
          .select()
          .single()

        if (error) {
          console.error(
            "Error actualizando estado:",
            error
          )

          alert(
            "No se pudo actualizar el estado: " +
            error.message
          )

          return
        }

        setCuentas((cuentasActuales) =>
          cuentasActuales.map((item) =>
            item.id === cuenta.id
              ? {
                  ...item,
                  estado: data.estado,
                  fecha_pago: data.fecha_pago,
                }
              : item
          )
        )

        if (cuentaSeleccionada?.id === cuenta.id) {
          setCuentaSeleccionada((actual) => ({
            ...actual,
            estado: data.estado,
            fecha_pago: data.fecha_pago,
          }))
        }

        alert(
          `La cuenta ${cuenta.numero} ahora está "${nuevoEstado}".`
        )
    }



  // ================================
  // GENERAR NUMERO DE CUENTA
  // ================================

  const generarNumeroCuenta = async () => {
    const año = new Date().getFullYear()

    const { data, error } = await supabase
      .from("cuentas_cobro")
      .select("numero")
      .like("numero", `CC-${año}-%`)
      .order("id", { ascending: false })
      .limit(1)

    if (error) {
      throw error
    }

    let consecutivo = 1

    if (data && data.length > 0) {
      const ultimoNumero = data[0].numero

      const partes = ultimoNumero.split("-")

      if (partes.length === 3) {
        const ultimoConsecutivo = parseInt(partes[2], 10)

        if (!isNaN(ultimoConsecutivo)) {
          consecutivo = ultimoConsecutivo + 1
        }
      }
    }

    return `CC-${año}-${String(consecutivo).padStart(4, "0")}`
  }

  // ================================
  // ACTUALIZAR DETALLE
  // ================================

  const actualizarDetalle = (index, campo, valor) => {
    const nuevosDetalles = [...detalles]

    nuevosDetalles[index][campo] = valor

    if (campo === "cantidad" || campo === "valor_unitario") {
      const cantidad = Number(nuevosDetalles[index].cantidad) || 0
      const valorUnitario =
        Number(nuevosDetalles[index].valor_unitario) || 0

      nuevosDetalles[index].valor_total =
        cantidad * valorUnitario
    }

    setDetalles(nuevosDetalles)
  }

  // ================================
  // AGREGAR SERVICIO
  // ================================

  const agregarDetalle = () => {
    setDetalles([
      ...detalles,
      {
        descripcion: "",
        unidad: "",
        cantidad: 1,
        valor_unitario: 0,
        valor_total: 0,
      },
    ])
  }

  // ================================
  // ELIMINAR SERVICIO
  // ================================

  const eliminarDetalle = (index) => {
    if (detalles.length === 1) {
      return
    }

    setDetalles(
      detalles.filter((_, i) => i !== index)
    )
  }

  // ================================
  // CALCULOS
  // ================================

  const subtotal = detalles.reduce(
    (total, detalle) =>
      total + (Number(detalle.valor_total) || 0),
    0
  )

  const retencion =
    Number(nuevaCuenta.retencion) || 0

  const total = subtotal - retencion

  // ================================
  // GUARDAR CUENTA
  // ================================
    const crearCuenta = async (detallesValidos) => {
      const numero = await generarNumeroCuenta()

      const { data: cuentaCreada, error: cuentaError } =
        await supabase
          .from("cuentas_cobro")
          .insert([
            {
              numero,
              cliente_id: Number(nuevaCuenta.cliente_id),
              fecha_emision: nuevaCuenta.fecha_emision,
              fecha_vencimiento:
                nuevaCuenta.fecha_vencimiento || null,
              estado: "pendiente",
              concepto: nuevaCuenta.concepto.trim(),
              observaciones:
                nuevaCuenta.observaciones.trim(),
              subtotal,
              retencion,
              total,
            },
          ])
          .select()
          .single()

      if (cuentaError) {
        throw cuentaError
      }

      const detallesParaGuardar = detallesValidos.map(
        (detalle, index) => ({
          cuenta_cobro_id: cuentaCreada.id,
          descripcion: detalle.descripcion.trim(),
          unidad: detalle.unidad.trim(),
          cantidad: Number(detalle.cantidad) || 0,
          valor_unitario:
            Number(detalle.valor_unitario) || 0,
          valor_total:
            Number(detalle.valor_total) || 0,
          orden: index + 1,
        })
      )

      const { error: detalleError } =
        await supabase
          .from("cuentas_cobro_detalle")
          .insert(detallesParaGuardar)

      if (detalleError) {
        throw detalleError
      }

      return numero
    }

    const actualizarCuenta = async (detallesValidos) => {
      const id = cuentaEditando.id

      // ===========================
      // ACTUALIZAR CABECERA
      // ===========================

      const { error: cuentaError } =
        await supabase
          .from("cuentas_cobro")
          .update({
            cliente_id: Number(nuevaCuenta.cliente_id),
            fecha_emision: nuevaCuenta.fecha_emision,
            fecha_vencimiento:
              nuevaCuenta.fecha_vencimiento || null,
            concepto: nuevaCuenta.concepto.trim(),
            observaciones:
              nuevaCuenta.observaciones.trim(),
            subtotal,
            retencion,
            total,
            updated_at: new Date().toISOString(),
          })
          .eq("id", id)

      if (cuentaError) {
        throw cuentaError
      }

      // ===========================
      // ELIMINAR DETALLES ANTERIORES
      // ===========================

      const { error: eliminarError } =
        await supabase
          .from("cuentas_cobro_detalle")
          .delete()
          .eq("cuenta_cobro_id", id)

      if (eliminarError) {
        throw eliminarError
      }

      // ===========================
      // INSERTAR LOS NUEVOS DETALLES
      // ===========================

      const detallesParaGuardar = detallesValidos.map(
        (detalle, index) => ({
          cuenta_cobro_id: id,
          descripcion: detalle.descripcion.trim(),
          unidad: detalle.unidad.trim(),
          cantidad: Number(detalle.cantidad) || 0,
          valor_unitario:
            Number(detalle.valor_unitario) || 0,
          valor_total:
            Number(detalle.valor_total) || 0,
          orden: index + 1,
        })
      )

      const { error: detalleError } =
        await supabase
          .from("cuentas_cobro_detalle")
          .insert(detallesParaGuardar)

      if (detalleError) {
        throw detalleError
      }

      return cuentaEditando.numero
    }

    const guardarCuenta = async () => {
      if (!nuevaCuenta.cliente_id) {
        alert("Debes seleccionar un cliente.")
        return
      }

      if (!nuevaCuenta.concepto.trim()) {
        alert("Debes ingresar el concepto.")
        return
      }

      const detallesValidos = detalles.filter(
        (detalle) =>
          detalle.descripcion.trim() !== ""
      )

      if (detallesValidos.length === 0) {
        alert("Debes agregar al menos un servicio.")
        return
      }

      setGuardando(true)

      try {
        let numero

        if (cuentaEditando) {
          // EDITAR
          numero = await actualizarCuenta(
            detallesValidos
          )

          alert(
            `Cuenta ${numero} actualizada correctamente.`
          )

        } else {
          // CREAR
          numero = await crearCuenta(
            detallesValidos
          )

          alert(
            `Cuenta ${numero} creada correctamente.`
          )
        }

        limpiarFormulario()
        await cargarDatos()

      } catch (error) {
        console.error(
          "Error guardando cuenta:",
          error
        )

        alert(
          "Ocurrió un error: " +
          error.message
        )

      } finally {
        setGuardando(false)
      }
    }

  // ================================
  // LIMPIAR FORMULARIO
  // ================================

  const limpiarFormulario = () => {
    setNuevaCuenta({
      cliente_id: "",
      fecha_emision:
        new Date().toISOString().split("T")[0],
      fecha_vencimiento: "",
      concepto: "",
      observaciones: "",
      retencion: 0,
    })



    setDetalles([
      {
        descripcion: "",
        unidad: "",
        cantidad: 1,
        valor_unitario: 0,
        valor_total: 0,
      },
    ])

    setMostrarModal(false)
    setCuentaEditando(null)
  }

  // ================================
  // FORMATO MONEDA
  // ================================

  const formatoMoneda = (valor) => {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      maximumFractionDigits: 0,
    }).format(valor)
  }

  // ================================
  // FILTRO
  // ================================

  const cuentasFiltradas = cuentas.filter(
    (cuenta) => {
      const texto =
        `${cuenta.numero} ${
          cuenta.clientes?.nombre || ""
        }`.toLowerCase()

      return texto.includes(
        busqueda.toLowerCase()
      )
    }
  )

  // ================================
  // RENDER
  // ================================

  return (

    <div className="cuentas-cobro-page">

   
      <div className="cuentas-header">

        <div className="cuentas-header-info">

        <h1>
        Cuentas de Cobro
       </h1>

        <p>
         Gestión de cuentas de cobro
        </p>

     </div>

      <div className="cuentas-search">
        <input
          type="text"
          placeholder="Buscar por número o cliente..."
          value={busqueda}
          onChange={(e) =>
            setBusqueda(e.target.value)
          }
        />

        <button
        className="btn_primary"
          onClick={() =>
            setMostrarModal(true)
          }
        >
          + Nueva cuenta
        </button>
      </div>

      {cargando ? (
        <p>
          Cargando cuentas...
        </p>
      ) : (
        <div>

          {cuentasFiltradas.length === 0 ? (
            <p>
              No hay cuentas de cobro registradas.
            </p>
              
          ) : (
            cuentasFiltradas.map((cuenta) => (
              <div
                  key={cuenta.id}
                  className="cuenta-card"
                >
                    
                <strong>
                  {cuenta.numero}
                </strong>

                <p>
                  Cliente:{" "}
                  {cuenta.clientes?.nombre ||
                    "Sin cliente"}
                </p>

                <p>
                  Fecha:{" "}
                  {cuenta.fecha_emision}
                </p>

                {cuenta.fecha_pago && (
                  <p>
                    Fecha de pago: {cuenta.fecha_pago}
                  </p>
                )}

                <p>
                  Total:{" "}
                  {formatoMoneda(
                    cuenta.total
                  )}
                </p>

                <p>
                  Estado:{" "}
                  {cuenta.estado}
                </p>
                <button
                className="btn_action"
                onClick={() => verCuenta(cuenta)}
              >
                Ver cuenta
              </button>
              <button
                  className="btn-action"
                  onClick={() => editarCuenta(cuenta)}
                >
                  Editar
              </button>

              <button
                className="btn-action"
                onClick={() => generarPDF(cuenta)}
                disabled={generandoPDF}
              >
                PDF
            </button>

             <div
              className="cuenta-estado-actions"
              style={{ marginTop: "10px" }}
            >

                    <button
                    className="btn-action"
                      onClick={() =>
                        cambiarEstado(cuenta, "pagada")
                      }
                      disabled={cuenta.estado === "pagada"}
                    >
                      Marcar como pagada
                    </button>

                    <button
                    className="btn-action"
                    
                      onClick={() =>
                        cambiarEstado(cuenta, "pendiente")
                      }
                      disabled={cuenta.estado === "pendiente"}
                    >
                      Marcar como pendiente
                    </button>

                    <button
                    className="btn-action"
                      onClick={() =>
                        cambiarEstado(cuenta, "anulada")
                      }
                      disabled={
                        cuenta.estado === "pagada" ||
                        cuenta.estado === "anulada"
                      }
                    >
                      Anular
                    </button>

                  </div>

              </div>
            ))
          )}

        {mostrarDetalle && cuentaSeleccionada && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            zIndex: 1000,
          }}
        >

          <div
            style={{
              background: "#f8f5f5c7",
              color: "#000000",
              width: "100%",
              maxWidth: "900px",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: "30px",
            }}
          >

            <h2>
              {cuentaSeleccionada.numero}
            </h2>

            <p>
              Cliente:{" "}
              {cuentaSeleccionada.clientes?.nombre ||
                "Sin cliente"}
            </p>

            <p>
              Documento:{" "}
              {cuentaSeleccionada.clientes?.documento ||
                "N/A"}
            </p>

            <p>
              Fecha de emisión:{" "}
              {cuentaSeleccionada.fecha_emision}
            </p>

            <p>
              Fecha límite de pago:{" "}
              {cuentaSeleccionada.fecha_vencimiento ||
                "No definida"}
            </p>

            <hr />

            <h3>
              Servicios
            </h3>

            {cargandoDetalle ? (
              <p>
                Cargando servicios...
              </p>
            ) : (
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                }}
              >
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Descripción</th>
                    <th>Unidad</th>
                    <th>Cantidad</th>
                    <th>Valor unitario</th>
                    <th>Total</th>
                  </tr>
                </thead>

                <tbody>
                  {detallesCuenta.map(
                    (detalle, index) => (
                      <tr key={detalle.id}>

                        <td>
                          {index + 1}
                        </td>

                        <td>
                          {detalle.descripcion}
                        </td>

                        <td>
                          {detalle.unidad}
                        </td>

                        <td>
                          {detalle.cantidad}
                        </td>

                        <td>
                          {formatoMoneda(
                            detalle.valor_unitario
                          )}
                        </td>

                        <td>
                          {formatoMoneda(
                            detalle.valor_total
                          )}
                        </td>

                      </tr>
                    )
                  )}
                </tbody>
              </table>
            )}

            <hr />

            <div
              style={{
                textAlign: "right",
              }}
            >
              <p>
                Subtotal:{" "}
                {formatoMoneda(
                  cuentaSeleccionada.subtotal
                )}
              </p>

              <p>
                Retención:{" "}
                {formatoMoneda(
                  cuentaSeleccionada.retencion
                )}
              </p>

              <h2>
                Total:{" "}
                {formatoMoneda(
                  cuentaSeleccionada.total
                )}
              </h2>

                <p>
                Estado:{" "}
                {cuentaSeleccionada.estado}
              </p>

              {cuentaSeleccionada.fecha_pago && (
                <p>
                  Fecha de pago:{" "}
                  {cuentaSeleccionada.fecha_pago}
              </p>
              )}
            </div>

            <hr />

            <h3>
              Concepto
            </h3>

            <p>
              {cuentaSeleccionada.concepto ||
                "Sin concepto"}
            </p>

            <h3>
              Observaciones
            </h3>

            <p>
              {cuentaSeleccionada.observaciones ||
                "Sin observaciones"}
            </p>

            <button
            className="btn-action"
              onClick={() => {
                setMostrarDetalle(false)
                setCuentaSeleccionada(null)
                setDetallesCuenta([])
              }}
            >
              Cerrar
            </button>

        </div>
  </div>
)}

        </div>
      )}

      {/* =========================
          MODAL
      ========================= */}

      {mostrarModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background:
              "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >

          <div
            style={{
              background: "#f8f5f5a7",
              color: "#000000",
              width: "100%",
              maxWidth: "900px",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: "25px",
            }}
          >

            <h2>
              {cuentaEditando
                ? `Editar ${cuentaEditando.numero}`
                : "Nueva Cuenta de Cobro"}
            </h2>

            {/* CLIENTE */}

            <div>
              <label>
                Cliente
              </label>

              <select
                value={
                  nuevaCuenta.cliente_id
                }
                onChange={(e) =>
                  setNuevaCuenta({
                    ...nuevaCuenta,
                    cliente_id:
                      e.target.value,
                  })
                }
              >
                <option value="">
                  Seleccionar cliente
                </option>

                {clientes.map((cliente) => (
                  <option
                    key={cliente.id}
                    value={cliente.id}
                  >
                    {cliente.nombre}
                  </option>
                ))}
              </select>
            </div>

            {/* FECHAS */}

            <div>
              <label>
                Fecha de emisión
              </label>

              <input
                type="date"
                value={
                  nuevaCuenta.fecha_emision
                }
                onChange={(e) =>
                  setNuevaCuenta({
                    ...nuevaCuenta,
                    fecha_emision:
                      e.target.value,
                  })
                }
              />
            </div>

            <div>
              <label>
                Fecha límite de pago
              </label>

              <input
                type="date"
                value={
                  nuevaCuenta.fecha_vencimiento
                }
                onChange={(e) =>
                  setNuevaCuenta({
                    ...nuevaCuenta,
                    fecha_vencimiento:
                      e.target.value,
                  })
                }
              />
            </div>

            {/* CONCEPTO */}

            <div>
              <label>
                Concepto
              </label>

              <textarea
                value={
                  nuevaCuenta.concepto
                }
                onChange={(e) =>
                  setNuevaCuenta({
                    ...nuevaCuenta,
                    concepto:
                      e.target.value,
                  })
                }
              />
            </div>

            {/* DETALLES */}

            <h3>
              Servicios
            </h3>

            {detalles.map(
              (detalle, index) => (
                <div
                  key={index}
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "2fr 1fr 1fr 1fr auto",
                    gap: "8px",
                    marginBottom: "10px",
                  }}
                >

                  <input
                    placeholder="Descripción"
                    value={
                      detalle.descripcion
                    }
                    onChange={(e) =>
                      actualizarDetalle(
                        index,
                        "descripcion",
                        e.target.value
                      )
                    }
                  />

                  <input
                    placeholder="Unidad"
                    value={
                      detalle.unidad
                    }
                    onChange={(e) =>
                      actualizarDetalle(
                        index,
                        "unidad",
                        e.target.value
                      )
                    }
                  />

                  <input
                    type="number"
                    placeholder="Cantidad"
                    value={
                      detalle.cantidad
                    }
                    onChange={(e) =>
                      actualizarDetalle(
                        index,
                        "cantidad",
                        e.target.value
                      )
                    }
                  />

                  <input
                    type="number"
                    placeholder="Valor"
                    value={
                      detalle.valor_unitario
                    }
                    onChange={(e) =>
                      actualizarDetalle(
                        index,
                        "valor_unitario",
                        e.target.value
                      )
                    }
                  />

                  <button
               
                    onClick={() =>
                      eliminarDetalle(index)
                    }
                  >
                    X
                  </button>

                  <span>
                    {formatoMoneda(
                      detalle.valor_total
                    )}
                  </span>

                </div>
              )
            )}

            <button
            
              onClick={agregarDetalle}
            >
              + Agregar servicio
            </button>

            {/* RETENCION */}

            <div>
              <label>
                Retención
              </label>

              <input
                type="number"
                value={
                  nuevaCuenta.retencion
                }
                onChange={(e) =>
                  setNuevaCuenta({
                    ...nuevaCuenta,
                    retencion:
                      e.target.value,
                  })
                }
              />
            </div>

            {/* OBSERVACIONES */}

            <div>
              <label>
                Observaciones
              </label>

              <textarea
                value={
                  nuevaCuenta.observaciones
                }
                onChange={(e) =>
                  setNuevaCuenta({
                    ...nuevaCuenta,
                    observaciones:
                      e.target.value,
                  })
                }
              />
            </div>

            {/* TOTALES */}

            <div
              style={{
                marginTop: "20px",
                textAlign: "right",
              }}
            >
              <p>
                Subtotal:{" "}
                {formatoMoneda(subtotal)}
              </p>

              <p>
                Retención:{" "}
                {formatoMoneda(retencion)}
              </p>

              <h2>
                Total:{" "}
                {formatoMoneda(total)}
              </h2>
            </div>

            {/* BOTONES */}

            <div>
              <button
                onClick={guardarCuenta}
                disabled={guardando}
              >
                {guardando
                  ? "Guardando..."
                  : "Guardar cuenta"}
              </button>

              <button
                onClick={limpiarFormulario}
                disabled={guardando}
              >
                Cancelar
              </button>
            </div>

          </div>
        </div>
      )}

       {cuentaPDF && (
          <div
            style={{
              position: "absolute",
              left: "-10000px",
              top: "0",
              width: "794px",
              background: "#ffffff",
            }}
          >
            <div ref={pdfRef}>
              <CuentaCobroPDF
                cuenta={cuentaPDF}
                detalles={detallesPDF}
                formatoMoneda={formatoMoneda}
              />
            </div>
          </div>
        )}

    </div>
    </div>

    
  )

  
}

export default CuentasCobro