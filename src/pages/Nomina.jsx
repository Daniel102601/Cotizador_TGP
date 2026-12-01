import { useState, useEffect } from "react"
import jsPDF from "jspdf"
import html2canvas from "html2canvas"
import NominaPDF from "../components/NominaPDF"
import { supabase } from "../lib/supabase"
import "./nomina.css"

function Nomina() {
  const fechaActual = new Date().toLocaleDateString("es-CO")

  // 🔹 STORAGE EN NUBE
  const [empleados, setEmpleados] = useState([])
  const [mostrarInforme, setMostrarInforme] = useState(false)
  const [mostrarResumenNomina, setMostrarResumenNomina] = useState(false)
const [resumenNomina, setResumenNomina] = useState([])
const [totalResumenNomina, setTotalResumenNomina] = useState(0)
const [mostrarFaltas, setMostrarFaltas] = useState(false)
const [faltas, setFaltas] = useState({})
const [diasExtra, setDiasExtra] = useState({})
const [valoresExtra, setValoresExtra] = useState({})
const [descuentos, setDescuentos] = useState({})
const [pagosContratistas, setPagosContratistas] = useState([])
const [nuevoContratista, setNuevoContratista] = useState({ nombre: "", concepto: "Abono", valor: "" })
const [mostrarEditarEmpleado, setMostrarEditarEmpleado] = useState(false)
const [empleadoEditar, setEmpleadoEditar] = useState(null)

  useEffect(() => {
    cargarEmpleados()
  }, [])

  const cargarEmpleados = async () => {
    const { data, error } = await supabase
      .from("empleados")
      .select("*")
      .order("nombre", { ascending: true })

    if (!error && data) {
      const empleadosMapeados = data.map(emp => ({
        ...emp,
        valorDia: Number(emp.valor_dia)
      }))
      setEmpleados(empleadosMapeados)
    }
  }

  const [empleadoActivo, setEmpleadoActivo] = useState(null)
  const [mostrarCrear, setMostrarCrear] = useState(false)

  const [nuevoEmpleado, setNuevoEmpleado] = useState({ nombre: "", documento: "", valorDia: "", celular: "" })
  const [valores, setValores] = useState({ dias: 0, prestamo: 0, horasExtra: 0, tieneDominical: false, domCantidad: 0, domValor: 0, fechaInicio: "", fechaFin:"" })

  // 🔹 GESTOR DE ADELANTOS
  const [adelantos, setAdelantos] = useState([])
  const [nuevoVale, setNuevoVale] = useState({ motivo: "", valor: "" })

  useEffect(() => {
    const totalAdelantos = adelantos.reduce((sum, a) => sum + Number(a.valor || 0), 0)
    setValores(prev => ({ ...prev, prestamo: totalAdelantos }))
  }, [adelantos])

  const abrirEmpleado = async (emp) => {
    setEmpleadoActivo(emp)
    setValores({ dias: 0, prestamo: 0, horasExtra: 0, tieneDominical: false, domCantidad: 0, domValor: 0, fechaInicio: "", fechaFin: "" })
    setNuevoVale({ motivo: "", valor: "" })
    
    const { data } = await supabase
      .from("adelantos")
      .select("*")
      .eq("empleado_id", emp.id)
      .eq("estado", "pendiente")
    
    if (data) setAdelantos(data)
  }

  const guardarVale = async () => {
    if (!nuevoVale.motivo || !nuevoVale.valor) return alert("Llena el motivo y el valor del vale")

    const { data, error } = await supabase
      .from("adelantos")
      .insert([{ empleado_id: empleadoActivo.id, motivo: nuevoVale.motivo, valor: Number(nuevoVale.valor), estado: "pendiente" }])
      .select()

    if (!error && data) {
      setAdelantos([...adelantos, data[0]])
      setNuevoVale({ motivo: "", valor: "" })
    } else {
      alert("Error al guardar el vale: " + error?.message)
    }
  }

  const eliminarVale = async (id) => {
    const { error } = await supabase.from("adelantos").delete().eq("id", id)
    if (!error) setAdelantos(adelantos.filter(a => a.id !== id))
  }

  const crearEmpleado = async () => {
    if (!nuevoEmpleado.nombre || !nuevoEmpleado.celular) return
    const { data, error } = await supabase.from("empleados").insert([{
      nombre: nuevoEmpleado.nombre, documento: nuevoEmpleado.documento, valor_dia: Number(nuevoEmpleado.valorDia), celular: nuevoEmpleado.celular, activo: true
    }]).select()
    if (!error && data) {
      setEmpleados([...empleados, { ...data[0], valorDia: Number(data[0].valor_dia) }])
      setNuevoEmpleado({ nombre: "", documento: "", valorDia: "", celular: "" })
      setMostrarCrear(false)
    }
  }

  const actualizarEmpleado = async () => {
    if (!empleadoEditar) return

    const nombre = String(empleadoEditar.nombre || "").trim()
    const documento = String(empleadoEditar.documento || "").trim()
    const celular = String(empleadoEditar.celular || "").trim()
    const valorDia = Number(empleadoEditar.valorDia)

    if (!nombre || !documento || !celular || empleadoEditar.valorDia === "") {
      return alert("Completa todos los datos del empleado.")
    }

    if (!Number.isFinite(valorDia) || valorDia <= 0) {
      return alert("El valor del día debe ser un número mayor que cero.")
    }

    const { error } = await supabase
      .from("empleados")
      .update({
        nombre,
        documento,
        celular,
        valor_dia: valorDia
      })
      .eq("id", empleadoEditar.id)

    if (error) {
      alert("Error al actualizar el empleado: " + error.message)
      return
    }

    setEmpleados(prev => prev.map(emp =>
      emp.id === empleadoEditar.id
        ? { ...emp, nombre, documento, celular, valorDia }
        : emp
    ))

    setMostrarEditarEmpleado(false)
    setEmpleadoEditar(null)
    alert("Empleado actualizado correctamente.")
  }

  const ocultarEmpleado = async (id, nombre) => {
    const confirmar = window.confirm(`¿Estás seguro de ocultar a ${nombre}? \n(No perderás su historial de pagos)`)
    if (!confirmar) return
    const { error } = await supabase.from("empleados").update({ activo: false }).eq("id", id)
    if (!error) setEmpleados(empleados.map(emp => emp.id === id ? { ...emp, activo: false } : emp))
  }

  const empleadosInactivos = empleados.filter(
  e => !e.activo
  )

  const reactivarEmpleado = async (id) => {

  const { error } = await supabase
    .from("empleados")
    .update({ activo: true })
    .eq("id", id)

  if (!error) {

    setEmpleados(
      empleados.map(emp =>
        emp.id === id
          ? { ...emp, activo: true }
          : emp
      )
    )

    alert("Empleado reactivado ✅")
  }
}

  const formato = (v) => Number(v).toLocaleString("es-CO", { style: "currency", currency: "COP", minimumFractionDigits: 0 })
  const fechaArchivo = () => new Date().toISOString().split("T")[0]

  const generarNominaCompleta = () => {
    const empleadosActivos = empleados.filter(emp => emp.activo)

    const resumen = empleadosActivos.map(emp => ({
      id: emp.id,
      nombre: emp.nombre,
      valorDia: emp.valorDia,
      dias: 14,
      faltas: 0,
      diasExtra: 0,
      valorExtra: 0,
      descuento: 0,
      total: emp.valorDia * 14
    }))

    const totalEmpleados = resumen.reduce((acc, emp) => acc + emp.total, 0)
    const totalExternos = pagosContratistas.reduce((acc, pago) => acc + Number(pago.valor || 0), 0)

    setResumenNomina(resumen)
    setTotalResumenNomina(totalEmpleados + totalExternos)
    setMostrarInforme(false)
    setMostrarResumenNomina(true)
  }

  const generarNominaConFaltas = () => {
    const empleadosConValoresInvalidos = empleados.filter(emp => emp.activo).filter(emp => {
      const falta = Number(faltas[emp.id] || 0)
      const diasAdicionales = Number(diasExtra[emp.id] || 0)
      const adicional = Number(valoresExtra[emp.id] || 0)
      const descuento = Number(descuentos[emp.id] || 0)
      return ![falta, diasAdicionales, adicional, descuento].every(Number.isFinite)
        || falta < 0 || falta > 14 || diasAdicionales < 0 || adicional < 0 || descuento < 0
    })
    if (empleadosConValoresInvalidos.length) {
      return alert("Revisa faltas, días adicionales, valores adicionales y descuentos. No se permiten valores negativos y las faltas deben estar entre 0 y 14.")
    }

    const empleadosActivos = empleados.filter(emp => emp.activo)

    let resumen
    try {
      resumen = empleadosActivos.map(emp => {
      const diasFaltados = Number(faltas[emp.id] || 0)
      const cantidadDiasExtra = Number(diasExtra[emp.id] || 0)
      const valorAdicional = Number(valoresExtra[emp.id] || 0)
      const valorDescuento = Number(descuentos[emp.id] || 0)
      const diasPagados = Math.max(0, 14 - diasFaltados + cantidadDiasExtra)
      const totalBase = diasPagados * Number(emp.valorDia || 0)
      const totalBruto = totalBase + valorAdicional
      const total = totalBruto - valorDescuento
      if (total < 0) throw new Error(`El descuento de ${emp.nombre} supera su pago bruto.`)

      return {
        id: emp.id,
        nombre: emp.nombre,
        valorDia: Number(emp.valorDia || 0),
        faltas: diasFaltados,
        diasExtra: cantidadDiasExtra,
        dias: diasPagados,
        valorExtra: valorAdicional,
        descuento: valorDescuento,
        totalBase,
        totalBruto,
        total
      }
      })
    } catch (error) {
      return alert(error.message)
    }

    const totalEmpleados = resumen.reduce((acc, emp) => acc + emp.total, 0)
    const totalExternos = pagosContratistas.reduce((acc, pago) => acc + Number(pago.valor || 0), 0)

    setResumenNomina(resumen)
    setTotalResumenNomina(totalEmpleados + totalExternos)
    setMostrarFaltas(false)
    setMostrarResumenNomina(true)
  }

  const agregarPagoContratista = () => {
    const nombre = nuevoContratista.nombre.trim()
    const valor = Number(nuevoContratista.valor)

    if (!nombre) return alert("Ingresa el nombre de la persona o negocio.")
    if (!Number.isFinite(valor) || valor <= 0) return alert("Ingresa un valor mayor que cero.")

    setPagosContratistas(prev => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        nombre,
        concepto: nuevoContratista.concepto,
        valor
      }
    ])
    setNuevoContratista({ nombre: "", concepto: "Abono", valor: "" })
  }

  const eliminarPagoContratista = (id) => {
    setPagosContratistas(prev => prev.filter(pago => pago.id !== id))
  }

  const descargarInformeQuincenal = () => {
    const pdf = new jsPDF("p", "mm", "a4")
    const pageWidth = pdf.internal.pageSize.getWidth()
    const pageHeight = pdf.internal.pageSize.getHeight()
    const margin = 15
    const contentWidth = pageWidth - margin * 2
    const right = pageWidth - margin

    const totalContratistas = pagosContratistas.reduce(
      (acc, pago) => acc + Number(pago.valor || 0), 0
    )
    const totalPersonal = resumenNomina.reduce(
      (acc, emp) => acc + Number(emp.total || 0), 0
    )
    const totalDescuentosPersonal = resumenNomina.reduce(
      (acc, emp) => acc + Number(emp.descuento || 0), 0
    )
    const totalDias = resumenNomina.reduce(
      (acc, emp) => acc + Number(emp.dias || 0), 0
    )

    let y = 0
    let pagina = 1

    const texto = (valor) => String(valor ?? "").replace(/\s+/g, " ").trim()
    const dinero = (valor) => formato(Number(valor || 0))

    const dibujarEncabezadoPagina = (esPrimera = false) => {
      pdf.setFillColor(23, 24, 25)
      pdf.rect(0, 0, pageWidth, esPrimera ? 39 : 25, "F")
      pdf.setFillColor(255, 204, 0)
      pdf.rect(0, esPrimera ? 39 : 25, pageWidth, 1.6, "F")

      pdf.setTextColor(255, 204, 0)
      pdf.setFont("helvetica", "bold")
      pdf.setFontSize(esPrimera ? 16 : 11)
      pdf.text("CONSTRUCCIONES TGP S.A.S.", margin, esPrimera ? 17 : 15)

      pdf.setTextColor(255, 255, 255)
      pdf.setFont("helvetica", "normal")
      pdf.setFontSize(esPrimera ? 9 : 7)
      pdf.text(
        esPrimera ? "INFORME QUINCENAL DE PAGOS" : "INFORME QUINCENAL DE PAGOS · CONTINUACIÓN",
        margin, esPrimera ? 25 : 20
      )

      if (esPrimera) {
        pdf.setTextColor(220, 224, 230)
        pdf.setFontSize(7.5)
        pdf.text("GESTIÓN ADMINISTRATIVA · NÓMINA Y PAGOS EXTERNOS", margin, 32)
      }
    }

    const dibujarPiePagina = () => {
      pdf.setDrawColor(220, 223, 228)
      pdf.line(margin, pageHeight - 15, right, pageHeight - 15)
      pdf.setFont("helvetica", "normal")
      pdf.setFontSize(7)
      pdf.setTextColor(125, 130, 138)
      pdf.text("Documento generado por el sistema TGP Nómina", margin, pageHeight - 9)
      pdf.text(`Página ${pagina}`, right, pageHeight - 9, { align: "right" })
    }

    const nuevaPagina = () => {
      dibujarPiePagina()
      pdf.addPage()
      pagina += 1
      dibujarEncabezadoPagina(false)
      y = 34
    }

    const asegurarEspacio = (alto = 10) => {
      if (y + alto > pageHeight - 21) nuevaPagina()
    }

    const tituloSeccion = (numero, titulo) => {
      asegurarEspacio(15)
      pdf.setFillColor(255, 204, 0)
      pdf.roundedRect(margin, y - 3.5, 7, 7, 1, 1, "F")
      pdf.setTextColor(23, 24, 25)
      pdf.setFont("helvetica", "bold")
      pdf.setFontSize(9)
      pdf.text(String(numero), margin + 3.5, y + 1.3, { align: "center" })
      pdf.text(titulo.toUpperCase(), margin + 11, y + 1.3)
      pdf.setDrawColor(220, 223, 228)
      pdf.line(margin + 11, y + 4, right, y + 4)
      y += 11
    }

    const encabezadoTablaPersonal = () => {
      asegurarEspacio(10)
      pdf.setFillColor(37, 40, 44)
      pdf.roundedRect(margin, y, contentWidth, 8, 1, 1, "F")
      pdf.setFont("helvetica", "bold")
      pdf.setFontSize(7)
      pdf.setTextColor(255, 204, 0)
      pdf.text("EMPLEADO", margin + 4, y + 5.3)
      pdf.text("DÍAS", 111, y + 5.3, { align: "center" })
      pdf.text("ADICIONAL", 145, y + 5.3, { align: "right" })
      pdf.text("DESCUENTO", 171, y + 5.3, { align: "right" })
      pdf.text("NETO A PAGAR", right - 3, y + 5.3, { align: "right" })
      y += 9
    }

    const encabezadoTablaExternos = () => {
      asegurarEspacio(10)
      pdf.setFillColor(37, 40, 44)
      pdf.roundedRect(margin, y, contentWidth, 8, 1, 1, "F")
      pdf.setFont("helvetica", "bold")
      pdf.setFontSize(7)
      pdf.setTextColor(255, 204, 0)
      pdf.text("PERSONA / NEGOCIO", margin + 4, y + 5.3)
      pdf.text("CONCEPTO", 125, y + 5.3)
      pdf.text("VALOR", right - 3, y + 5.3, { align: "right" })
      y += 9
    }

    // Primera página: portada ejecutiva y resumen
    dibujarEncabezadoPagina(true)
    y = 49

    pdf.setTextColor(90, 96, 105)
    pdf.setFont("helvetica", "normal")
    pdf.setFontSize(8)
    pdf.text("Fecha de generación", margin, y)
    pdf.text("Personal liquidado", 82, y)
    pdf.text("Pagos externos", 143, y)

    pdf.setTextColor(23, 24, 25)
    pdf.setFont("helvetica", "bold")
    pdf.setFontSize(9)
    pdf.text(fechaArchivo(), margin, y + 5)
    pdf.text(String(resumenNomina.length), 82, y + 5)
    pdf.text(String(pagosContratistas.length), 143, y + 5)

    y += 16
    const metricas = [
      { label: "TOTAL PERSONAL", value: dinero(totalPersonal), x: margin, w: 57 },
      { label: "PAGOS EXTERNOS", value: dinero(totalContratistas), x: margin + 61, w: 57 },
      { label: "TOTAL GENERAL", value: dinero(totalResumenNomina), x: margin + 122, w: 61 }
    ]

    metricas.forEach((item, index) => {
      pdf.setFillColor(index === 2 ? 23 : 246, index === 2 ? 24 : 247, index === 2 ? 25 : 249)
      pdf.roundedRect(item.x, y, item.w, 20, 2, 2, "F")
      pdf.setFont("helvetica", "bold")
      pdf.setFontSize(6.5)
      pdf.setTextColor(index === 2 ? 255 : 105, index === 2 ? 204 : 110, index === 2 ? 0 : 118)
      pdf.text(item.label, item.x + 4, y + 6)
      pdf.setFontSize(index === 2 ? 9 : 8)
      pdf.setTextColor(index === 2 ? 255 : 35, index === 2 ? 204 : 39, index === 2 ? 0 : 43)
      pdf.text(item.value, item.x + 4, y + 14)
    })

    y += 30
    tituloSeccion("1", "Liquidación de personal")
    encabezadoTablaPersonal()

    resumenNomina.forEach((emp, index) => {
      asegurarEspacio(8)
      if (index % 2 === 0) {
        pdf.setFillColor(247, 248, 250)
        pdf.rect(margin, y, contentWidth, 7.5, "F")
      }
      pdf.setDrawColor(231, 233, 237)
      pdf.line(margin, y + 7.5, right, y + 7.5)
      pdf.setFont("helvetica", "normal")
      pdf.setFontSize(7)
      pdf.setTextColor(48, 53, 60)
      const nombre = texto(emp.nombre)
      pdf.text(nombre.length > 39 ? `${nombre.slice(0, 36)}...` : nombre, margin + 4, y + 5)
      pdf.text(String(emp.dias ?? 0), 111, y + 5, { align: "center" })
      pdf.text(dinero(emp.valorExtra), 145, y + 5, { align: "right" })
      pdf.setTextColor(166, 72, 65)
      pdf.text(dinero(emp.descuento), 171, y + 5, { align: "right" })
      pdf.setFont("helvetica", "bold")
      pdf.setTextColor(35, 39, 43)
      pdf.text(dinero(emp.total), right - 3, y + 5, { align: "right" })
      y += 7.5
    })

    asegurarEspacio(19)
    y += 3
    pdf.setFont("helvetica", "normal")
    pdf.setFontSize(7.5)
    pdf.setTextColor(166, 72, 65)
    pdf.text("Total descuentos aplicados", 139, y + 3, { align: "right" })
    pdf.text(dinero(totalDescuentosPersonal), right - 3, y + 3, { align: "right" })
    y += 6
    pdf.setFont("helvetica", "bold")
    pdf.setTextColor(35, 39, 43)
    pdf.text("Subtotal personal neto", 139, y + 3, { align: "right" })
    pdf.text(dinero(totalPersonal), right - 3, y + 3, { align: "right" })
    y += 12

    if (pagosContratistas.length > 0) {
      tituloSeccion("2", "Pagos a contratistas y terceros")
      encabezadoTablaExternos()

      pagosContratistas.forEach((pago, index) => {
        asegurarEspacio(8)
        if (index % 2 === 0) {
          pdf.setFillColor(247, 248, 250)
          pdf.rect(margin, y, contentWidth, 7.5, "F")
        }
        pdf.setDrawColor(231, 233, 237)
        pdf.line(margin, y + 7.5, right, y + 7.5)
        pdf.setFont("helvetica", "normal")
        pdf.setFontSize(7)
        pdf.setTextColor(48, 53, 60)
        const nombre = texto(pago.nombre)
        pdf.text(nombre.length > 48 ? `${nombre.slice(0, 45)}...` : nombre, margin + 4, y + 5)
        pdf.text(texto(pago.concepto).slice(0, 25), 125, y + 5)
        pdf.setFont("helvetica", "bold")
        pdf.text(dinero(pago.valor), right - 3, y + 5, { align: "right" })
        y += 7.5
      })

      asegurarEspacio(12)
      y += 3
      pdf.setFont("helvetica", "bold")
      pdf.setFontSize(8)
      pdf.setTextColor(35, 39, 43)
      pdf.text("Subtotal pagos externos", 139, y + 3, { align: "right" })
      pdf.text(dinero(totalContratistas), right - 3, y + 3, { align: "right" })
      y += 12
    }

    asegurarEspacio(25)
    y += 2
    pdf.setFillColor(23, 24, 25)
    pdf.roundedRect(margin, y, contentWidth, 17, 2, 2, "F")
    pdf.setFillColor(255, 204, 0)
    pdf.rect(margin, y, 2, 17, "F")
    pdf.setFont("helvetica", "bold")
    pdf.setFontSize(8)
    pdf.setTextColor(255, 255, 255)
    pdf.text("TOTAL GENERAL A PAGAR", margin + 7, y + 7)
    pdf.setFontSize(12)
    pdf.setTextColor(255, 204, 0)
    pdf.text(dinero(totalResumenNomina), right - 5, y + 11, { align: "right" })

    y += 24
    if (y < pageHeight - 25) {
      pdf.setFont("helvetica", "italic")
      pdf.setFontSize(7)
      pdf.setTextColor(120, 125, 133)
      pdf.text(
        `Resumen de ${resumenNomina.length} empleado(s), ${totalDias} día(s) liquidados y ${pagosContratistas.length} pago(s) externo(s).`,
        margin, y
      )
    }

    // Numeración final en todas las páginas
    const totalPaginas = pdf.internal.getNumberOfPages()
    for (let i = 1; i <= totalPaginas; i++) {
      pdf.setPage(i)
      if (i > 1) {
        pdf.setDrawColor(220, 223, 228)
        pdf.line(margin, pageHeight - 15, right, pageHeight - 15)
        pdf.setFont("helvetica", "normal")
        pdf.setFontSize(7)
        pdf.setTextColor(125, 130, 138)
        pdf.text("Documento generado por el sistema TGP Nómina", margin, pageHeight - 9)
      }
      pdf.setFont("helvetica", "normal")
      pdf.setFontSize(7)
      pdf.setTextColor(125, 130, 138)
      pdf.text(`Página ${i} de ${totalPaginas}`, right, pageHeight - 9, { align: "right" })
    }

    pdf.save(`Informe_Quincenal_TGP_${fechaArchivo()}.pdf`)
  }

  const sueldo = valores.dias * (empleadoActivo?.valorDia || 0)
  const dominicales = valores.tieneDominical ? valores.domCantidad * valores.domValor : 0
  const neto = Number(sueldo) + Number(dominicales) + Number(valores.horasExtra) - Number(valores.prestamo)

  const procesarPagoNomina = async () => {
    await supabase.from("nominas").insert([{
      empleado_id: empleadoActivo.id, fecha_inicio: valores.fechaInicio || null, fecha_fin: valores.fechaFin || null,
      dias: Number(valores.dias) || 0, horas_extra: Number(valores.horasExtra) || 0, prestamo: Number(valores.prestamo) || 0,
      dom_cantidad: Number(valores.domCantidad) || 0, dom_valor: Number(valores.domValor) || 0, total: neto
    }])

    if (adelantos.length > 0) {
      await supabase.from("adelantos").update({ estado: "pagado" }).eq("empleado_id", empleadoActivo.id).eq("estado", "pendiente")
      setAdelantos([])
      setValores(prev => ({...prev, prestamo: 0}))
    }
  }

  const generarPDFBlob = async () => {
    const input = document.getElementById("pdf-nomina")
    const canvas = await html2canvas(input, { scale: 2 })
    const pdf = new jsPDF("p", "mm", "a4")
    const width = 210
    const height = (canvas.height * width) / canvas.width
    pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, width, height)
    return pdf
  }

  const descargarPDF = async () => {
    const pdf = await generarPDFBlob()
    await procesarPagoNomina()
    pdf.save(`Nomina_${empleadoActivo.nombre}_${fechaArchivo()}.pdf`)
    alert("¡Nómina procesada! Los vales han sido descontados y reiniciados para la próxima semana. ✅")
  }

  const enviarWhatsApp = async () => {
    const pdf = await generarPDFBlob()
    await procesarPagoNomina()
    pdf.save(`Nomina_${empleadoActivo.nombre}_${fechaArchivo()}.pdf`)

    let numero = empleadoActivo.celular.replace(/\D/g, "")
    if (!numero.startsWith("57")) numero = "57" + numero
    window.open(`https://wa.me/${numero}?text=${encodeURIComponent(`Hola ${empleadoActivo.nombre}, te comparto tu recibo de nómina del día ${fechaArchivo()}`)}`, "_blank")
    alert("¡Nómina procesada! Los vales han sido descontados y reiniciados para la próxima semana. ✅")
  }

  const obtenerIniciales = (nombre) => {
    const partes = nombre.trim().split(" ");
    if (partes.length >= 2) return (partes[0][0] + partes[1][0]).toUpperCase();
    return nombre.substring(0, 2).toUpperCase();
  }

  // 🔥 VISTA PRINCIPAL (DASHBOARD)
  if (!empleadoActivo) {
    const empleadosActivos = empleados.filter(e => e.activo)
    const totalNomina = empleadosActivos.reduce((acc, emp) => acc + (emp.valorDia || 0) * 30, 0)
    const promedioDia = empleadosActivos.length > 0 ? empleadosActivos.reduce((acc, e) => acc + e.valorDia, 0) / empleadosActivos.length : 0

    return (
      <div className="contenedor-master" style={{ padding: "15px", background: "#f1f5f9", minHeight: "100vh", fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>
        <style>{`
          /* ANTI-DESBORDES GLOBAL */
          .contenedor-master { width: 100%; max-width: 100vw; overflow-x: hidden; box-sizing: border-box; }
          .contenedor-master * { box-sizing: border-box; }

          .emp-card { background: #fff; padding: 20px; border-radius: 20px; box-shadow: 0 4px 15px rgba(0,0,0,0.03); display: flex; flex-direction: column; align-items: center; border: 1px solid #e2e8f0; transition: transform 0.2s, box-shadow 0.2s; position: relative; overflow: hidden; width: 100%; }
          .emp-card:hover { transform: translateY(-3px); box-shadow: 0 12px 30px rgba(0,0,0,0.08); border-color: #cbd5e1; }
          .emp-card::before { content: ""; position: absolute; top: 0; left: 0; width: 100%; height: 5px; background: #FFD000; }
          
          .header-app { display: flex; justify-content: space-between; align-items: center; margin-bottom: 25px; flex-wrap: wrap; gap: 15px; }
          .grid-dash { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 15px; width: 100%; }
          .grid-emp { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 20px; width: 100%; }
          
          .btn-nomina { flex: 1; padding: 12px; background: #000; color: #FFD000; border: none; border-radius: 12px; font-weight: 700; cursor: pointer; transition: 0.2s; width: 100%; }
          .btn-nomina:hover { background: #222; }
          .btn-eliminar { width: 45px; height: 45px; background: #fee2e2; color: #ef4444; border: none; border-radius: 12px; font-size: 18px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: 0.2s; flex-shrink: 0; }
          .btn-eliminar:hover { background: #fca5a5; color: #b91c1c; }

          .input-pro { width: 100%; padding: 14px; border-radius: 12px; border: 1px solid #cbd5e1; font-size: 15px; background: #f8fafc; outline: none; transition: 0.2s; color: #000; }
          .input-pro:focus { border-color: #000; box-shadow: 0 0 0 3px rgba(255, 208, 0, 0.3); }

          @media (max-width: 600px) {
            .header-app { flex-direction: column; align-items: stretch; text-align: center; }
            .btn-crear { width: 100%; padding: 16px !important; font-size: 16px !important; }
            .grid-emp { gap: 12px; }
          }
        `}</style>

      <div className="header-app">
            <div>
              <h1
                style={{
                  margin: 0,
                  color: "#000",
                  fontSize: "28px",
                  fontWeight: "900",
                  letterSpacing: "-0.5px"
                }}
              >
                TGP Nómina
              </h1>

              <p
                style={{
                  margin: "4px 0 0 0",
                  color: "#64748b",
                  fontSize: "15px"
                }}
              >
                Panel de control administrativo
              </p>
            </div>

            <div
              style={{
                display: "flex",
                gap: "10px",
                flexWrap: "wrap"
              }}
            >
              <button
                style={{
                  ...btnFlotante,
                  background: "#000",
                  color: "#FFD000"
                }}
                onClick={() => setMostrarInforme(true)}
              >
                📊 Informe Quincenal
              </button>

              <button
                className="btn-crear"
                style={btnFlotante}
                onClick={() => setMostrarCrear(true)}
              >
                + Añadir Personal
              </button>
            </div>
          </div>

        <div className="grid-dash">
          <DashboardCard title="Base Nómina (Aprox Mensual)" value={formato(totalNomina)} icon="💰" color="#000" />
          <DashboardCard title="Promedio Pago Diario" value={formato(promedioDia)} icon="📈" color="#FFD000" textColor="#000" />
        </div>

        <div style={{ marginTop: "40px", marginBottom: "15px" }}>
          <h2 style={{ color: "#000", margin: 0, fontSize: "20px", fontWeight: "800" }}>Personal Activo ({empleadosActivos.length})</h2>
        </div>

        {empleadosActivos.length === 0 ? (
          <div style={{ textAlign: "center", padding: "50px", background: "#fff", borderRadius: "20px", color: "#94a3b8" }}>
            <h3 style={{ margin: 0 }}>No hay empleados activos</h3>
            <p>Toca "+ Añadir Personal" para empezar.</p>
          </div>
        ) : (
          <div className="grid-emp">
            {empleadosActivos.map(emp => (
              <div key={emp.id} className="emp-card">
                <div style={avatarStyle}>{obtenerIniciales(emp.nombre)}</div>
                <h3 style={{ margin: "5px 0 2px 0", color: "#000", fontSize: "18px", fontWeight: "700", textAlign: "center" }}>{emp.nombre}</h3>
                <p style={{ margin: 0, color: "#64748b", fontSize: "13px" }}>ID: {emp.documento}</p>
                <div style={tagStyle}>Tarifa: <strong style={{ color: "#000" }}>{formato(emp.valorDia)}</strong> / día</div>
                <div style={{ display: "flex", gap: "10px", width: "100%" }}>
                  <button onClick={() => abrirEmpleado(emp)} className="btn-nomina">Pagar Nómina</button>
                  <button onClick={() => ocultarEmpleado(emp.id, emp.nombre)} className="btn-eliminar" title="Ocultar">🗑️</button>
                  <button
                  style={{
                    background: "#FFD000",
                    color: "#000",
                    border: "none",
                    borderRadius: "12px",
                    padding: "12px",
                    cursor: "pointer",
                    fontWeight: "700"
                  }}
                  onClick={() => {
                    setEmpleadoEditar({...emp})
                    setMostrarEditarEmpleado(true)
                  }}
                >
                  ✏️
                </button>
                </div>
              </div>
            ))}
          </div>
        )}

       {empleadosInactivos.length > 0 && (
          <>
            <div
               style={{
            ...modalPro,
            maxWidth: "700px",
            background: "#fff",
            color: "#000"
            }}
            >
              <h2
                style={{
                  color: "#64748b",
                  margin: 0
                }}
              >
                Personal Inactivo
              </h2>
            </div>

            <div className="grid-emp">
              {empleadosInactivos.map(emp => (
                <div
                  key={emp.id}
                  className="emp-card"
                  style={{ opacity: 0.8 }}
                >
                  <h3
                  style={{
                    color:"#000"
                  }}>{emp.nombre}</h3>

                  <button
                    style={btnGuardar}
                    onClick={() =>
                      reactivarEmpleado(emp.id)
                    }
                  >
                    🔄 Reactivar
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {/* MODAL CREAR EMPLEADO */}
        {mostrarCrear && (
          <div style={overlayStyle}>
            <div style={modalPro}>
              <h2 style={{ marginTop: 0, color: "#000", fontSize: "24px", fontWeight: "800" }}>Nuevo Registro</h2>
              <p style={{ color: "#64748b", fontSize: "14px", marginBottom: "20px" }}>Ingresa los datos del trabajador.</p>
              <Input label="Nombre Completo" value={nuevoEmpleado.nombre} onChange={(v) => setNuevoEmpleado({ ...nuevoEmpleado, nombre: v })} />
              <Input label="Documento (Cédula/NIT)" value={nuevoEmpleado.documento} onChange={(v) => setNuevoEmpleado({ ...nuevoEmpleado, documento: v })} type="number"/>
              <Input label="Valor Día Laborado ($)" type="number" value={nuevoEmpleado.valorDia} onChange={(v) => setNuevoEmpleado({ ...nuevoEmpleado, valorDia: v })} />
              <Input label="Teléfono (WhatsApp)" value={nuevoEmpleado.celular} onChange={(v) => setNuevoEmpleado({ ...nuevoEmpleado, celular: v })} type="number"/>
              <div style={{ display: "flex", gap: "10px", marginTop: "30px", flexDirection: "column" }}>
                <button style={btnGuardar} onClick={crearEmpleado}>Guardar Empleado</button>
                <button style={btnCancelar} onClick={() => setMostrarCrear(false)}>Cancelar</button>
              </div>
            </div>
          </div>
        )}


        {mostrarEditarEmpleado && empleadoEditar && (
          <div className="nomina-overlay">
            <div className="nomina-modal-editar">
              <div className="nomina-modal-header">
                <div>
                  <span className="nomina-eyebrow">GESTIÓN DE PERSONAL</span>
                  <h2>Editar empleado</h2>
                  <p>Actualiza la información personal y la tarifa del trabajador.</p>
                </div>
                <button
                  type="button"
                  className="nomina-modal-cerrar"
                  onClick={() => {
                    setMostrarEditarEmpleado(false)
                    setEmpleadoEditar(null)
                  }}
                  aria-label="Cerrar ventana"
                >×</button>
              </div>

              <div className="nomina-formulario-editar">
                <div className="nomina-campo">
                  <label htmlFor="editar-nombre">Nombre completo</label>
                  <input
                    id="editar-nombre"
                    type="text"
                    autoComplete="name"
                    value={empleadoEditar.nombre || ""}
                    onChange={e => setEmpleadoEditar({ ...empleadoEditar, nombre: e.target.value })}
                    placeholder="Nombre completo del empleado"
                  />
                </div>

                <div className="nomina-campo">
                  <label htmlFor="editar-documento">Documento de identidad</label>
                  <input
                    id="editar-documento"
                    type="text"
                    inputMode="numeric"
                    value={empleadoEditar.documento || ""}
                    onChange={e => setEmpleadoEditar({ ...empleadoEditar, documento: e.target.value })}
                    placeholder="Número de documento"
                  />
                </div>

                <div className="nomina-campo">
                  <label htmlFor="editar-celular">Teléfono / WhatsApp</label>
                  <input
                    id="editar-celular"
                    type="tel"
                    autoComplete="tel"
                    value={empleadoEditar.celular || ""}
                    onChange={e => setEmpleadoEditar({ ...empleadoEditar, celular: e.target.value })}
                    placeholder="Número de contacto"
                  />
                </div>

                <div className="nomina-campo">
                  <label htmlFor="editar-valor-dia">Valor del día laborado (COP)</label>
                  <input
                    id="editar-valor-dia"
                    type="number"
                    min="1"
                    step="1"
                    inputMode="numeric"
                    value={empleadoEditar.valorDia ?? ""}
                    onChange={e => setEmpleadoEditar({ ...empleadoEditar, valorDia: e.target.value })}
                    placeholder="Ej. 80000"
                  />
                </div>
              </div>

              <div className="nomina-modal-acciones">
                <button
                  type="button"
                  className="nomina-btn-cancelar"
                  onClick={() => {
                    setMostrarEditarEmpleado(false)
                    setEmpleadoEditar(null)
                  }}
                >Cancelar</button>
                <button
                  type="button"
                  className="nomina-btn-guardar"
                  onClick={actualizarEmpleado}
                >Guardar cambios</button>
              </div>
            </div>
          </div>
        )}

      {/* MODAL INFORME QUINCENAL */}
              {mostrarInforme && (
                <div style={overlayStyle}>
                  <div style={modalPro}>
                    <h2
                      style={{
                        marginTop: 0,
                        color: "#000",
                        fontSize: "24px",
                        fontWeight: "800"
                      }}
                    >
                      📊 Informe Quincenal
                    </h2>

                    <p
                      style={{
                        color: "#64748b",
                        marginBottom: "20px"
                      }}
                    >
                      ¿La nómina está completa?
                    </p>

                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "10px"
                      }}
                    >
                      <button
                        style={btnGuardar}
                        onClick={() =>{
                          generarNominaCompleta()
                        }}
                      >
                        ✅ Sí
                      </button>

                      <button
                        style={btnCancelar}
                        onClick={() => {
                           setMostrarInforme(false)
                           setFaltas({})
                           setDiasExtra({})
                           setValoresExtra({})
                           setDescuentos({})
                           setPagosContratistas([])
                           setNuevoContratista({ nombre: "", concepto: "Abono", valor: "" })
                           setMostrarFaltas(true)
                        }}
                      >
                        ❌ No
                      </button>

                      <button
                        style={btnCancelar}
                        onClick={() => setMostrarInforme(false)}
                      >
                        Cerrar
                      </button>
                    </div>
                  </div>
                </div>
              )}


    {mostrarFaltas && (
          <div style={overlayStyle} className="nomina-ajustes-overlay">
            <div className="nomina-ajustes-modal" style={{ ...modalPro, maxWidth: "1180px", color: "#000" }}>
              <header className="nomina-ajustes-header">
                <div className="nomina-ajustes-header-copy">
                  <span className="nomina-ajustes-eyebrow">CONSTRUCCIONES TGP S.A.S. · GESTIÓN ADMINISTRATIVA</span>
                  <h2>Ajustes de nómina y pagos adicionales</h2>
                  <p>Revisa las novedades de cada empleado y registra los pagos externos antes de generar el informe quincenal.</p>
                </div>
                <div className="nomina-ajustes-header-mark">TGP</div>
              </header>

              <div className="nomina-ajustes-instruccion">
                <span className="nomina-ajustes-info-icon">i</span>
                <span>Los campos que dejes vacíos se tomarán como <strong>0</strong>. Verifica los valores antes de generar el informe.</span>
              </div>

              {/* Encabezados de columnas */}
              <section className="nomina-ajustes-personal">
                <div className="nomina-ajustes-section-heading">
                  <div><span>01</span><div><h3>Novedades del personal</h3><p>Registra ausencias, días adicionales, valores extra y descuentos.</p></div></div>
                  <small>{empleados.filter(emp => emp.activo).length} empleados activos</small>
                </div>
              <div className="nomina-ajuste-encabezados">
                <div>Empleado</div>
                <div>Faltas</div>
                <div>Días extra</div>
                <div>Adicional ($)</div>
                <div>Descuento ($)</div>
              </div>

              <div
                style={{
                  maxHeight: "450px",
                  overflowY: "auto",
                  paddingRight: "5px"
                }}
              >
                {empleados
                  .filter(emp => emp.activo)
                  .map(emp => (
                    <div
                      key={emp.id}
                      className="nomina-ajuste-fila"
                    >
                      <strong className="nomina-ajuste-nombre" title={emp.nombre}>
                        {emp.nombre}
                      </strong>

                      {/* Input de Faltas */}
                      <div className="nomina-ajuste-control">
                        <input
                          type="number"
                          min="0"
                          max="14"
                          placeholder="0"
                          value={faltas[emp.id] || ""}
                          onChange={(e) => setFaltas({ ...faltas, [emp.id]: e.target.value })}
                          style={{
                            width: "60px",
                            padding: "8px",
                            borderRadius: "8px",
                            border: "1px solid #fca5a5",
                            textAlign: "center",
                            background: "#fef2f2",
                            color: "#ef4444",
                            fontWeight: "bold",
                            outline: "none"
                          }}
                        />
                      </div>

                      {/* Input de Días Extra */}
                      <div className="nomina-ajuste-control">
                        <input
                          type="number"
                          min="0"
                          placeholder="0"
                          value={diasExtra[emp.id] || ""}
                          onChange={(e) => setDiasExtra({ ...diasExtra, [emp.id]: e.target.value })}
                          style={{
                            width: "60px",
                            padding: "8px",
                            borderRadius: "8px",
                            border: "1px solid #6ee7b7",
                            textAlign: "center",
                            background: "#ecfdf5",
                            color: "#10b981",
                            fontWeight: "bold",
                            outline: "none"
                          }}
                        />
                      </div>

                      {/* Valor monetario adicional para este empleado */}
                      <div className="nomina-ajuste-control">
                        <input
                          type="number"
                          min="0"
                          step="1000"
                          placeholder="0"
                          value={valoresExtra[emp.id] || ""}
                          onChange={(e) => setValoresExtra({ ...valoresExtra, [emp.id]: e.target.value })}
                          aria-label={`Valor adicional para ${emp.nombre}`}
                        />
                      </div>

                      {/* Descuento monetario para este empleado */}
                      <div className="nomina-ajuste-control">
                        <input
                          type="number"
                          min="0"
                          step="1000"
                          placeholder="0"
                          value={descuentos[emp.id] || ""}
                          onChange={(e) => setDescuentos({ ...descuentos, [emp.id]: e.target.value })}
                          aria-label={`Descuento para ${emp.nombre}`}
                        />
                      </div>
                    </div>
                  ))}
              </div>
              </section>

              <section className="nomina-contratistas-panel">
                <div className="nomina-contratistas-titulo">
                  <div>
                    <h3>Pagos a contratistas externos</h3>
                    <p>Registra personas o negocios que deban incluirse en este informe.</p>
                  </div>
                  <span>{pagosContratistas.length} registro(s)</span>
                </div>

                <div className="nomina-contratistas-form">
                  <label>
                    Persona o negocio
                    <input
                      type="text"
                      value={nuevoContratista.nombre}
                      onChange={(e) => setNuevoContratista({ ...nuevoContratista, nombre: e.target.value })}
                      placeholder="Nombre o razón social"
                    />
                  </label>

                  <label>
                    Concepto
                    <select
                      value={nuevoContratista.concepto}
                      onChange={(e) => setNuevoContratista({ ...nuevoContratista, concepto: e.target.value })}
                    >
                      <option value="Abono">Abono</option>
                      <option value="Pago completo">Pago completo</option>
                      <option value="Excedente">Excedente</option>
                      <option value="Otro">Otro</option>
                    </select>
                  </label>

                  <label>
                    Valor (COP)
                    <input
                      type="number"
                      min="1"
                      step="1000"
                      value={nuevoContratista.valor}
                      onChange={(e) => setNuevoContratista({ ...nuevoContratista, valor: e.target.value })}
                      placeholder="0"
                    />
                  </label>

                  <button type="button" className="nomina-contratista-agregar" onClick={agregarPagoContratista}>
                    + Agregar pago
                  </button>
                </div>

                {pagosContratistas.length > 0 && (
                  <div className="nomina-contratistas-lista">
                    {pagosContratistas.map(pago => (
                      <div className="nomina-contratista-item" key={pago.id}>
                        <div>
                          <strong>{pago.nombre}</strong>
                          <span>{pago.concepto}</span>
                        </div>
                        <strong>{formato(pago.valor)}</strong>
                        <button type="button" onClick={() => eliminarPagoContratista(pago.id)} aria-label={`Eliminar pago de ${pago.nombre}`}>
                          ×
                        </button>
                      </div>
                    ))}
                    <div className="nomina-contratistas-total">
                      <span>Total contratistas</span>
                      <strong>{formato(pagosContratistas.reduce((sum, pago) => sum + Number(pago.valor || 0), 0))}</strong>
                    </div>
                  </div>
                )}
              </section>

              <div className="nomina-ajustes-footer">
                <div className="nomina-ajustes-footer-note">Confirma que todas las novedades estén correctas antes de continuar.</div>
                <div className="nomina-ajustes-footer-actions">
                <button
                  style={btnGuardar}
                  onClick={generarNominaConFaltas}
                >
                  📊 Generar Informe
                </button>

                <button
                  style={btnCancelar}
                  onClick={() => {
                    setMostrarFaltas(false)
                    setFaltas({})
                    setDiasExtra({})
                    setValoresExtra({})
                    setDescuentos({})
                    setPagosContratistas([])
                    setNuevoContratista({ nombre: "", concepto: "Abono", valor: "" })
                  }}
                >
                  Cancelar
                </button>
                </div>
              </div>
            </div>
          </div>
        )}

      {mostrarResumenNomina && (
        <div style={overlayStyle}>
          <div style={{ ...modalPro, maxWidth: "760px", background: "#fff", color: "#000" }}>
            <h2 style={{ marginTop: 0, color: "#202327" }}>Resumen de nómina catorcenal</h2>
            <p style={{ color: "#667085", fontSize: "13px", marginTop: "-8px" }}>
              Revisa los valores del personal y los pagos externos antes de generar el informe.
            </p>

            <div style={{ maxHeight: "430px", overflowY: "auto" }}>
              <h3 style={{ fontSize: "13px", color: "#344054", margin: "16px 0 8px" }}>Personal</h3>
              {resumenNomina.map(emp => (
                <div key={emp.id} className="nomina-resumen-fila">
                  <div>
                    <strong>{emp.nombre}</strong>
                    <span>{emp.dias} días · Base: {formato(emp.totalBase ?? (emp.dias * emp.valorDia))}</span>
                    {Number(emp.valorExtra || 0) > 0 && <span>Valor adicional: {formato(emp.valorExtra)}</span>}
                    {Number(emp.descuento || 0) > 0 && <span className="nomina-resumen-descuento">Descuento: -{formato(emp.descuento)}</span>}
                  </div>
                  <strong>{formato(emp.total)}</strong>
                </div>
              ))}

              {pagosContratistas.length > 0 && (
                <>
                  <h3 style={{ fontSize: "13px", color: "#344054", margin: "20px 0 8px" }}>Contratistas externos</h3>
                  {pagosContratistas.map(pago => (
                    <div key={pago.id} className="nomina-resumen-fila">
                      <div>
                        <strong>{pago.nombre}</strong>
                        <span>{pago.concepto}</span>
                      </div>
                      <strong>{formato(pago.valor)}</strong>
                    </div>
                  ))}
                </>
              )}
            </div>

            <div className="nomina-resumen-totales">
              <div><span>Descuentos de personal</span><strong>{formato(resumenNomina.reduce((sum, emp) => sum + Number(emp.descuento || 0), 0))}</strong></div>
              <div><span>Subtotal personal (neto)</span><strong>{formato(resumenNomina.reduce((sum, emp) => sum + Number(emp.total || 0), 0))}</strong></div>
              <div><span>Subtotal contratistas</span><strong>{formato(pagosContratistas.reduce((sum, pago) => sum + Number(pago.valor || 0), 0))}</strong></div>
              <div className="nomina-resumen-total-general"><span>Total general</span><strong>{formato(totalResumenNomina)}</strong></div>
            </div>

            <div style={{ display: "flex", gap: "10px", marginTop: "20px" }}>
              <button style={btnGuardar} onClick={descargarInformeQuincenal}>
                Descargar informe PDF
              </button>
              <button style={btnCancelar} onClick={() => setMostrarResumenNomina(false)}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    )
  }

  // 🔥 VISTA DE NÓMINA INDIVIDUAL (BLINDADA PARA CELULAR)
  return (
    <div className="contenedor-nomina" style={{ padding: "15px", background: "#f1f5f9", minHeight: "100vh", fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        /* ANTI-DESBORDES GLOBAL PARA LA VISTA INDIVIDUAL */
        .contenedor-nomina { width: 100%; max-width: 100vw; overflow-x: hidden; box-sizing: border-box; }
        .contenedor-nomina * { box-sizing: border-box; }

        .btn-volver-top { display: inline-flex; align-items: center; gap: 8px; padding: 10px 16px; background: #fff; color: #000; border: 1px solid #e2e8f0; border-radius: 12px; font-weight: 700; cursor: pointer; margin-bottom: 15px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); }
        
        .header-empleado { background: #fff; padding: 20px; border-radius: 20px; margin-bottom: 20px; border: 1px solid #e2e8f0; border-left: 6px solid #FFD000; display: flex; align-items: center; gap: 15px; position: relative; box-shadow: 0 4px 15px rgba(0,0,0,0.03); width: 100%; }
        .tarifa-badge { background: #000; color: #FFD000; padding: 6px 12px; border-radius: 10px; font-weight: 800; font-size: 13px; position: absolute; right: 20px; top: 20px; }

        .seccion-card { background: #fff; padding: 20px; border-radius: 20px; margin-bottom: 15px; border: 1px solid #e2e8f0; box-shadow: 0 4px 15px rgba(0,0,0,0.03); width: 100%; }
        
        .grid-2-col { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; width: 100%; }
        .botones-accion { display: flex; gap: 15px; margin-top: 25px; width: 100%; }
        .btn-accion { flex: 1; padding: 16px; border-radius: 14px; font-weight: 800; cursor: pointer; font-size: 16px; text-align: center; border: none; }
        
        .vale-card { background: #f8fafc; border: 1px solid #e2e8f0; padding: 15px; border-radius: 12px; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: center; width: 100%; }

        @media (max-width: 600px) {
          .contenedor-nomina { padding: 10px !important; }
          .header-empleado { flex-direction: column; align-items: flex-start; padding: 15px; gap: 10px; }
          .tarifa-badge { position: static; margin-top: 5px; display: inline-block; }
          .grid-2-col { grid-template-columns: 1fr; gap: 12px; }
          .botones-accion { flex-direction: column; gap: 12px; }
          .botones-accion button { width: 100%; }
          .seccion-card { padding: 15px; }
        }
      `}</style>

      <button onClick={() => setEmpleadoActivo(null)} className="btn-volver-top">
        ⬅ Volver al panel
      </button>

      {/* 🔹 ENCABEZADO REDISEÑADO Y ORGANIZADO */}
      <div className="header-empleado">
        <div style={{...avatarStyle, margin: 0, width: "55px", height: "55px", fontSize: "20px"}}>{obtenerIniciales(empleadoActivo.nombre)}</div>
        <div style={{ flex: 1 }}>
          <h2 style={{ margin: 0, color: "#000", fontSize: "22px", fontWeight: "900", lineHeight: "1.2" }}>{empleadoActivo.nombre}</h2>
          <p style={{ color: "#64748b", margin: "4px 0 0 0", fontSize: "14px", fontWeight: "500" }}>C.C. {empleadoActivo.documento}</p>
        </div>
        <div className="tarifa-badge">
          {formato(empleadoActivo.valorDia)} / día
        </div>
      </div>

      <div className="seccion-card">
        <h3 style={{marginTop: 0, fontSize: "18px", color: "#000", borderBottom: "1px solid #f1f5f9", paddingBottom: "10px"}}>💰 Detalles de Ingresos</h3>
        <div className="grid-2-col">
          <Input label="Periodo inicio" type="date" value={valores.fechaInicio} onChange={(v) => setValores({ ...valores, fechaInicio: v })} />
          <Input label="Periodo fin" type="date" value={valores.fechaFin} onChange={(v) => setValores({ ...valores, fechaFin: v })} />
        </div>
        <div className="grid-2-col" style={{marginTop: "12px"}}>
          <Input label="Días trabajados" type="number" onChange={(v) => setValores({ ...valores, dias: v })} />
          <Input label="Extras Por Pagar ($)" type="number" onChange={(v) => setValores({ ...valores, horasExtra: v })} />
        </div>
        <div style={{ marginTop: "12px" }}>
          <label style={{ fontSize: "13px", fontWeight: "700", color: "#000", display: "block", marginBottom: "6px" }}>¿Tiene Dominical?</label>
          <select className="input-pro" onChange={(e) => setValores({ ...valores, tieneDominical: e.target.value === "si" })}>
            <option value="no">No</option>
            <option value="si">Sí</option>
          </select>
        </div>
        {valores.tieneDominical && (
          <div className="grid-2-col" style={{marginTop: "12px"}}>
            <Input label="Cant. dominicales" type="number" onChange={(v) => setValores({ ...valores, domCantidad: v })} />
            <Input label="Valor dominical ($)" type="number" onChange={(v) => setValores({ ...valores, domValor: v })} />
          </div>
        )}
      </div>

      <div className="seccion-card">
        <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #f1f5f9", paddingBottom: "10px", marginBottom: "15px"}}>
            <h3 style={{marginTop: 0, marginBottom: 0, fontSize: "18px", color: "#000"}}>📉 Vales y Adelantos</h3>
        </div>

        <div style={{ background: "#f8fafc", padding: "15px", borderRadius: "12px", marginBottom: "20px", border: "1px solid #e2e8f0" }}>
          <p style={{ margin: "0 0 10px 0", fontSize: "13px", fontWeight: "700", color: "#000" }}>+ Registrar Nuevo Vale</p>
          <div className="grid-2-col">
            <Input label="Motivo (Ej. Pasajes)" value={nuevoVale.motivo} onChange={(v) => setNuevoVale({ ...nuevoVale, motivo: v })} />
            <Input label="Valor ($)" type="number" value={nuevoVale.valor} onChange={(v) => setNuevoVale({ ...nuevoVale, valor: v })} />
          </div>
          <button onClick={guardarVale} style={{ width: "100%", marginTop: "15px", background: "#000", color: "#FFD000", border: "none", padding: "12px", borderRadius: "10px", fontWeight: "700", cursor: "pointer" }}>
            Guardar Vale en la Nube ☁️
          </button>
        </div>

        {adelantos.length === 0 ? (
            <p style={{ color: "#94a3b8", fontSize: "14px", textAlign: "center", margin: "10px 0" }}>Sin adelantos pendientes.</p>
        ) : (
          <div>
            <p style={{ fontSize: "13px", fontWeight: "700", color: "#000", marginBottom: "10px" }}>Vales Guardados:</p>
            {adelantos.map((adelanto) => (
              <div key={adelanto.id} className="vale-card">
                <div style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                  <p style={{ margin: 0, fontWeight: "700", color: "#000", fontSize: "15px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{adelanto.motivo}</p>
                  <p style={{ margin: 0, color: "#64748b", fontSize: "13px" }}>{new Date(adelanto.fecha).toLocaleDateString()}</p>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 }}>
                  <p style={{ margin: 0, fontWeight: "800", color: "#ef4444", fontSize: "15px" }}>- {formato(adelanto.valor)}</p>
                  <button onClick={() => eliminarVale(adelanto.id)} style={{ background: "#fee2e2", color: "#ef4444", border: "none", width: "35px", height: "35px", borderRadius: "8px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title="Eliminar">🗑️</button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div style={{ marginTop: "20px", padding: "15px", background: "#fff", borderRadius: "12px", border: "2px dashed #cbd5e1", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontWeight: "700", color: "#475569", fontSize: "14px" }}>Total Deducciones:</span>
            <span style={{ fontWeight: "900", color: "#ef4444", fontSize: "20px" }}>- {formato(valores.prestamo)}</span>
        </div>
      </div>

      <div className="seccion-card" style={{ background: "#000", color: "#fff", border: "none" }}>
        <h3 style={{marginTop: 0, color: "#94a3b8", fontSize: "14px", textTransform: "uppercase", letterSpacing: "1px"}}>📊 Liquidación Final</h3>
        <div style={{ display: "flex", justifyContent: "space-between", margin: "8px 0", fontSize: "15px" }}><p style={{margin:0}}>Sueldo Base:</p> <p style={{margin:0, fontWeight:"600"}}>{formato(sueldo)}</p></div>
        <div style={{ display: "flex", justifyContent: "space-between", margin: "8px 0", fontSize: "15px" }}><p style={{margin:0}}>Dominicales:</p> <p style={{margin:0, fontWeight:"600"}}>{formato(dominicales)}</p></div>
        <div style={{ display: "flex", justifyContent: "space-between", margin: "8px 0", fontSize: "15px" }}><p style={{margin:0}}>Horas Extras:</p> <p style={{margin:0, fontWeight:"600"}}>{formato(valores.horasExtra)}</p></div>
        <div style={{ display: "flex", justifyContent: "space-between", margin: "8px 0", color: "#f87171", fontSize: "15px" }}><p style={{margin:0}}>Deducciones (Vales):</p> <p style={{margin:0, fontWeight:"600"}}>- {formato(valores.prestamo)}</p></div>
        
        <hr style={{ borderColor: "#333", margin: "15px 0" }} />
        
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>
            <h2 style={{ margin: 0, fontSize: "18px", color: "#e2e8f0" }}>Total a Pagar:</h2>
            <h2 style={{ color: "#FFD000", margin: 0, fontSize: "28px", fontWeight: "900" }}>{formato(neto)}</h2>
        </div>
      </div>

      <div className="botones-accion">
        <button className="btn-accion" style={{ background: "#fff", color: "#000", border: "2px solid #000" }} onClick={descargarPDF}>📄 Descargar PDF</button>
        <button className="btn-accion" style={{ background: "#25D366", color: "#fff", boxShadow: "0 4px 15px rgba(37, 211, 102, 0.3)" }} onClick={enviarWhatsApp}>📲 Enviar WhatsApp</button>
      </div>

      <div style={{ position: "absolute", left: "-9999px" }}>
      <NominaPDF
          datos={{ ...empleadoActivo, fecha: fechaActual, fechaInicio: valores.fechaInicio, fechaFin: valores.fechaFin }}
          calculos={{ sueldo, dominicales, extras: valores.horasExtra, prestamo: valores.prestamo, neto }}
          formatoMoneda={formato}
          />
      </div>
    </div>
  )
}

// 🔹 COMPONENTES UI REUTILIZABLES
const Input = ({ label, value, onChange, type = "text" }) => (
  <div style={{ width: "100%" }}>
    <label style={{ fontSize: "13px", fontWeight: "700", color: "#000", marginBottom: "6px", display: "block" }}>{label}</label>
    <input type={type} value={value} onChange={(e) => onChange(e.target.value)} className="input-pro" />
  </div>
)

const DashboardCard = ({ title, value, icon, color, textColor = "#fff" }) => (
  <div style={{ background: color, color: textColor, padding: "24px", borderRadius: "20px", display: "flex", alignItems: "center", justifyContent: "space-between", boxShadow: "0 10px 20px rgba(0,0,0,0.08)", width: "100%" }}>
    <div>
      <p style={{ margin: 0, fontSize: "13px", fontWeight: "600", opacity: 0.8 }}>{title}</p>
      <h3 style={{ margin: "5px 0 0 0", fontSize: "26px", fontWeight: "900", letterSpacing: "-0.5px" }}>{value}</h3>
    </div>
    <div style={{ fontSize: "35px", filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.1))" }}>{icon}</div>
  </div>
)

const avatarStyle = { width: "65px", height: "65px", borderRadius: "50%", background: "#000", color: "#FFD000", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "22px", fontWeight: "900", marginBottom: "12px", boxShadow: "0 4px 10px rgba(0,0,0,0.15)", flexShrink: 0 }
const tagStyle = { background: "#f8fafc", color: "#64748b", padding: "6px 14px", borderRadius: "20px", fontSize: "13px", marginTop: "12px", marginBottom: "20px", border: "1px solid #e2e8f0" }
const overlayStyle = { position: "fixed", top: 0, left: 0, width: "100%", height: "100%", background: "rgba(0, 0, 0, 0.6)", backdropFilter: "blur(5px)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 1000, padding: "15px" }
const modalPro = { background: "#fff", padding: "30px", borderRadius: "24px", width: "100%", maxWidth: "400px", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.3)", maxHeight: "90vh", overflowY: "auto" }
const btnFlotante = { background: "#FFD000", color: "#000", border: "none", borderRadius: "14px", fontSize: "15px", fontWeight: "800", cursor: "pointer", boxShadow: "0 4px 15px rgba(255, 208, 0, 0.4)", padding: "14px 24px" }
const btnGuardar = { width: "100%", padding: "16px", background: "#000", color: "#FFD000", border: "none", borderRadius: "14px", fontWeight: "800", cursor: "pointer", fontSize: "16px" }
const btnCancelar = { width: "100%", padding: "16px", background: "#f1f5f9", color: "#475569", border: "none", borderRadius: "14px", fontWeight: "700", cursor: "pointer", fontSize: "16px" }

export default Nomina