import logo from "../assets/logo.png"

function NominaPDF({ datos, calculos, formatoMoneda }) {
  const formatFecha = (fecha) => {
    if (!fecha) return "-"
    const texto = String(fecha).substring(0, 10)
    const partes = texto.split("-")
    return partes.length === 3
      ? `${partes[2]}/${partes[1]}/${partes[0]}`
      : String(fecha)
  }

  const diasTrabajados = Number(calculos.dias ?? datos.dias ?? 0)
  const sueldo = Number(calculos.sueldo || 0)
  const dominicales = Number(calculos.dominicales || 0)
  const extras = Number(calculos.extras || 0)
  const prestamo = Number(calculos.prestamo || 0)
  const totalDevengado = sueldo + dominicales + extras
  const totalDeducciones = prestamo
  const totalNeto = Number(calculos.neto ?? (totalDevengado - totalDeducciones))

  const fechaEmision = formatFecha(datos.fecha)
  const periodo = `${formatFecha(datos.fechaInicio)} — ${formatFecha(datos.fechaFin)}`

  const fila = (concepto, valor, tipo = "devengado") => (
    <tr>
      <td style={styles.tdConcepto}>{concepto}</td>
      <td style={styles.tdValor}>
        {tipo === "devengado" ? formatoMoneda(valor) : "—"}
      </td>
      <td style={{ ...styles.tdValor, color: tipo === "deduccion" ? "#B42318" : "#9AA0A6" }}>
        {tipo === "deduccion" ? formatoMoneda(valor) : "—"}
      </td>
    </tr>
  )

  return (
    <div id="pdf-nomina" style={styles.documento}>
      <div style={styles.marcaAgua}>
        <img src={logo} alt="" style={styles.logoAgua} />
      </div>

      <div style={styles.contenido}>
        <header style={styles.header}>
          <div style={styles.identidad}>
            <img src={logo} alt="Logo TGP" style={styles.logo} />
            <div>
              <div style={styles.empresa}>CONSTRUCCIONES TGP S.A.S.</div>
              <div style={styles.subtituloEmpresa}>GESTIÓN ADMINISTRATIVA · TALENTO HUMANO</div>
            </div>
          </div>
          <div style={styles.documentoTipo}>
            <div style={styles.etiqueta}>COMPROBANTE</div>
            <div style={styles.tituloDocumento}>DESPRENDIBLE DE NÓMINA</div>
            <div style={styles.fechaEmision}>Emisión: {fechaEmision}</div>
          </div>
        </header>

        <div style={styles.lineaAmarilla} />

        <section style={styles.seccionDatos}>
          <div style={styles.seccionTitulo}>
            <span style={styles.numeroSeccion}>01</span>
            <span>INFORMACIÓN DEL COLABORADOR</span>
          </div>

          <div style={styles.datosGrid}>
            <div style={styles.dato}>
              <span style={styles.label}>NOMBRE DEL EMPLEADO</span>
              <strong style={styles.nombre}>{datos.nombre || "No especificado"}</strong>
            </div>
            <div style={styles.dato}>
              <span style={styles.label}>DOCUMENTO DE IDENTIDAD</span>
              <strong style={styles.valorDato}>{datos.documento || "—"}</strong>
            </div>
            <div style={styles.dato}>
              <span style={styles.label}>PERÍODO LIQUIDADO</span>
              <strong style={styles.valorDato}>{periodo}</strong>
            </div>
          </div>

          <div style={styles.indicadores}>
            <div style={styles.indicadorDias}>
              <span style={styles.indicadorLabel}>DÍAS TRABAJADOS / PAGADOS</span>
              <strong style={styles.indicadorValor}>{diasTrabajados}</strong>
              <span style={styles.indicadorUnidad}>días</span>
            </div>
            <div style={styles.indicadorTarifa}>
              <span style={styles.indicadorLabel}>VALOR POR DÍA</span>
              <strong style={styles.tarifaValor}>
                {formatoMoneda(datos.valorDia || (diasTrabajados > 0 ? sueldo / diasTrabajados : 0))}
              </strong>
            </div>
          </div>
        </section>

        <section style={styles.seccionLiquidacion}>
          <div style={styles.seccionTitulo}>
            <span style={styles.numeroSeccion}>02</span>
            <span>DETALLE DE LIQUIDACIÓN</span>
          </div>

          <table style={styles.tabla}>
            <thead>
              <tr>
                <th style={styles.thConcepto}>CONCEPTO</th>
                <th style={styles.thValor}>DEVENGADO</th>
                <th style={styles.thValor}>DEDUCCIONES</th>
              </tr>
            </thead>
            <tbody>
              {fila("Sueldo por días trabajados", sueldo)}
              {fila("Dominicales y festivos", dominicales)}
              {fila("Horas extras", extras)}
              {fila("Préstamos / vales pendientes", prestamo, "deduccion")}
            </tbody>
          </table>
        </section>

        <section style={styles.resumen}>
          <div style={styles.resumenDetalle}>
            <div style={styles.resumenTitulo}>RESUMEN DE PAGO</div>
            <div style={styles.lineaResumen}>
              <span>Total devengado</span>
              <strong>{formatoMoneda(totalDevengado)}</strong>
            </div>
            <div style={styles.lineaResumen}>
              <span>Total deducciones</span>
              <strong style={{ color: "#B42318" }}>− {formatoMoneda(totalDeducciones)}</strong>
            </div>
            <div style={styles.divisorResumen} />
            <div style={styles.netoLabel}>NETO A PAGAR</div>
            <div style={styles.netoValor}>{formatoMoneda(totalNeto)}</div>
          </div>
        </section>

        <section style={styles.firmas}>
          <div style={styles.firma}>
            <div style={styles.lineaFirma} />
            <strong>RESPONSABLE DE NÓMINA</strong>
            <span>CONSTRUCCIONES TGP S.A.S.</span>
          </div>
          <div style={styles.firma}>
            <div style={styles.lineaFirma} />
            <strong>RECIBÍ CONFORME</strong>
            <span>Firma del empleado</span>
          </div>
        </section>

        <footer style={styles.footer}>
          <span>CONSTRUCCIONES TGP S.A.S.</span>
          <span>Documento generado electrónicamente · TGP Nómina</span>
        </footer>
      </div>
    </div>
  )
}

const styles = {
  documento: {
    width: "190mm",
    minHeight: "277mm",
    boxSizing: "border-box",
    margin: "0 auto",
    padding: "13mm 14mm 11mm",
    position: "relative",
    overflow: "hidden",
    background: "#FFFFFF",
    color: "#202124",
    fontFamily: "Arial, Helvetica, sans-serif",
    WebkitPrintColorAdjust: "exact",
    printColorAdjust: "exact"
  },
  marcaAgua: {
    position: "absolute",
    inset: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 0,
    pointerEvents: "none"
  },
  logoAgua: {
    width: "105mm",
    maxWidth: "75%",
    opacity: 0.035,
    objectFit: "contain"
  },
  contenido: { position: "relative", zIndex: 1 },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    minHeight: "23mm"
  },
  identidad: { display: "flex", alignItems: "center", gap: "12px" },
  logo: { width: "19mm", height: "19mm", objectFit: "contain" },
  empresa: { fontSize: "15px", fontWeight: 800, letterSpacing: "0.35px", color: "#171819" },
  subtituloEmpresa: { marginTop: "5px", fontSize: "7px", letterSpacing: "1.1px", color: "#777E87" },
  documentoTipo: { textAlign: "right" },
  etiqueta: { display: "inline-block", padding: "4px 7px", background: "#FFF3BF", color: "#6F5900", fontSize: "7px", fontWeight: 800, letterSpacing: "1px" },
  tituloDocumento: { marginTop: "6px", fontSize: "10px", fontWeight: 800, color: "#171819" },
  fechaEmision: { marginTop: "4px", fontSize: "8px", color: "#747B84" },
  lineaAmarilla: { height: "2.5mm", marginTop: "5mm", background: "#FFCC00" },
  seccionDatos: { marginTop: "9mm" },
  seccionTitulo: { display: "flex", alignItems: "center", gap: "8px", marginBottom: "5mm", fontSize: "8px", fontWeight: 800, letterSpacing: "0.8px", color: "#343A40" },
  numeroSeccion: { display: "inline-flex", alignItems: "center", justifyContent: "center", width: "7mm", height: "7mm", background: "#171819", color: "#FFCC00", fontSize: "8px" },
  datosGrid: { display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: "3mm", padding: "5mm", border: "1px solid #E4E7EB", background: "#FAFAFA" },
  datoPrincipal: { gridColumn: "1 / -1", paddingBottom: "3mm", borderBottom: "1px solid #E5E7EB" },
  dato: { display: "flex", flexDirection: "column", gap: "5px" },
  label: { fontSize: "7px", fontWeight: 700, letterSpacing: "0.65px", color: "#858B93" },
  nombre: { fontSize: "13px", color: "#171819" },
  valorDato: { fontSize: "9px", color: "#30363D" },
  indicadores: { display: "grid", gridTemplateColumns: "1fr 1.5fr", gap: "3mm", marginTop: "3mm" },
  indicadorDias: { padding: "4mm 5mm", background: "#171819", color: "#FFFFFF" },
  indicadorTarifa: { padding: "4mm 5mm", border: "1px solid #E4E7EB", background: "#FFFFFF" },
  indicadorLabel: { display: "block", fontSize: "7px", fontWeight: 700, letterSpacing: "0.6px", color: "#AEB4BC" },
  indicadorValor: { display: "inline-block", marginTop: "3px", fontSize: "22px", color: "#FFCC00" },
  indicadorUnidad: { marginLeft: "6px", fontSize: "9px", color: "#D5D8DC" },
  tarifaValor: { display: "block", marginTop: "7px", fontSize: "12px", color: "#24282D" },
  seccionLiquidacion: { marginTop: "9mm" },
  tabla: { width: "100%", borderCollapse: "collapse", fontSize: "9px" },
  thConcepto: { padding: "10px 11px", background: "#171819", color: "#FFCC00", textAlign: "left", fontSize: "7px", letterSpacing: "0.5px" },
  thValor: { padding: "10px 8px", background: "#171819", color: "#FFCC00", textAlign: "right", fontSize: "7px", letterSpacing: "0.4px" },
  tdConcepto: { padding: "11px", borderBottom: "1px solid #E9EBEE", color: "#353B42" },
  tdValor: { padding: "11px 8px", borderBottom: "1px solid #E9EBEE", textAlign: "right", color: "#353B42", whiteSpace: "nowrap" },
  resumen: { display: "flex", justifyContent: "flex-end", marginTop: "8mm" },
  resumenDetalle: { width: "75mm", padding: "5mm", background: "#F6F7F8", border: "1px solid #E3E5E8" },
  resumenTitulo: { marginBottom: "4mm", fontSize: "8px", fontWeight: 800, letterSpacing: "0.8px", color: "#626A73" },
  lineaResumen: { display: "flex", justifyContent: "space-between", gap: "8px", margin: "3mm 0", fontSize: "9px", color: "#555D66" },
  divisorResumen: { height: "1px", margin: "4mm 0", background: "#D9DDE1" },
  netoLabel: { fontSize: "8px", fontWeight: 800, letterSpacing: "0.7px", color: "#656C74" },
  netoValor: { marginTop: "2mm", fontSize: "19px", fontWeight: 800, color: "#171819" },
  nota: { marginTop: "8mm", padding: "3mm 4mm", borderLeft: "3px solid #FFCC00", background: "#FFFBEA", fontSize: "8px", lineHeight: 1.5, color: "#646A70" },
  firmas: { display: "flex", justifyContent: "space-between", gap: "20mm", marginTop: "19mm", textAlign: "center" },
  firma: { width: "42%", display: "flex", flexDirection: "column", gap: "4px", fontSize: "7px", color: "#343A40" },
  lineaFirma: { height: "1px", marginBottom: "5px", background: "#555D66" },
  footer: { display: "flex", justifyContent: "space-between", gap: "10px", marginTop: "12mm", paddingTop: "4mm", borderTop: "1px solid #E3E5E8", fontSize: "6.5px", color: "#9298A0" }
}

export default NominaPDF
