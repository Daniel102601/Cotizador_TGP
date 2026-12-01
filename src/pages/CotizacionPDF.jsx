import React from "react"

function CotizacionPDF({
  numeroCotizacion,
  fecha,
  cliente,
  items = [],
  subtotal,
  administracion,
  imprevistos,
  utilidad,
  iva,
  totalGeneral,
  garantia,
  tiempoEntrega,
  observaciones,
  formatoMoneda
}) {
  const mostrar = (valor) =>
    valor === null || valor === undefined || String(valor).trim() === ""
      ? "—"
      : String(valor)

  return (
    <div id="pdf-cotizacion" style={s.page}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;500;600;700;800&display=swap');
        #pdf-cotizacion, #pdf-cotizacion * {
          box-sizing: border-box;
          font-family: 'Open Sans', Arial, sans-serif;
        }
        #pdf-cotizacion {
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        #pdf-cotizacion .item-row:nth-child(even) { background: #F5F5F2; }
        #pdf-cotizacion .item-row { break-inside: avoid; page-break-inside: avoid; }
        #pdf-cotizacion .description { white-space: pre-line; overflow-wrap: anywhere; }
      `}</style>

      {/* Cabecera de papelería: composición editorial, sin tarjetas decorativas */}
      <header style={s.header}>
        <div style={s.headerLeft}>
          <img src="/logo192.png" alt="CONSTRUCCIONES TGP S.A.S." style={s.logo} />
          <div style={s.companyBlock}>
            <div style={s.companyName}>CONSTRUCCIONES TGP <span style={s.companySuffix}>S.A.S.</span></div>
            <div style={s.companyDescriptor}>CONSTRUCCIÓN · REMODELACIÓN · MANTENIMIENTO</div>
            <div style={s.companyData}>
              <span>NIT 901.790.921</span>
              <span>+57 350 859 8273 · +57 301 687 2575</span>
              <span>construccionestgp@gmail.com</span>
            </div>
          </div>
        </div>

        <div style={s.headerRight}>
          <div style={s.documentEyebrow}>DOCUMENTO COMERCIAL</div>
          <div style={s.documentTitle}>Cotización</div>
          <div style={s.documentNumber}>{mostrar(numeroCotizacion)}</div>
          <div style={s.documentDate}>Fecha de emisión: {mostrar(fecha)}</div>
        </div>
      </header>

      <div style={s.yellowRule} />

      {/* Identificación del destinatario */}
      <section style={s.clientSection}>
        <div style={s.kicker}>PROPUESTA DIRIGIDA A</div>
        <div style={s.clientName}>{mostrar(cliente?.nombre)}</div>
        <div style={s.clientGrid}>
          <div style={s.clientCell}>
            <span style={s.fieldLabel}>NIT / CÉDULA</span>
            <span style={s.fieldValue}>{mostrar(cliente?.documento)}</span>
          </div>
          <div style={s.clientCell}>
            <span style={s.fieldLabel}>TELÉFONO</span>
            <span style={s.fieldValue}>{mostrar(cliente?.telefono)}</span>
          </div>
          <div style={{...s.clientCell, gridColumn: "1 / -1"}}>
            <span style={s.fieldLabel}>DIRECCIÓN / LUGAR DE EJECUCIÓN</span>
            <span style={s.fieldValue}>{mostrar(cliente?.direccion)}</span>
          </div>
        </div>
      </section>

      {/* Partidas presupuestales */}
      <section style={s.itemsSection}>
        <div style={s.sectionHeading}>
          <span style={s.sectionNumber}>01</span>
          <span style={s.sectionTitle}>DESCRIPCIÓN DE ACTIVIDADES Y PRESUPUESTO</span>
          <span style={s.sectionLine} />
        </div>

        <table style={s.table}>
          <thead>
            <tr>
              <th style={{...s.th, width: "6%", textAlign: "center"}}>ÍTEM</th>
              <th style={{...s.th, width: "44%", textAlign: "left"}}>DESCRIPCIÓN / ESPECIFICACIÓN</th>
              <th style={{...s.th, width: "10%", textAlign: "center"}}>CANT.</th>
              <th style={{...s.th, width: "20%", textAlign: "right"}}>VALOR UNITARIO</th>
              <th style={{...s.th, width: "20%", textAlign: "right"}}>VALOR TOTAL</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <tr className="item-row" key={item.id ?? index}>
                <td style={{...s.td, textAlign: "center", color: "#7D8388"}}>{index + 1}</td>
                <td style={{...s.td, color: "#25282B", fontWeight: 600}}>
                  <div className="description">{mostrar(item.descripcion)}</div>
                </td>
                <td style={{...s.td, textAlign: "center", whiteSpace: "nowrap"}}>{mostrar(item.cantidad)}</td>
                <td style={{...s.td, textAlign: "right", whiteSpace: "nowrap"}}>{formatoMoneda(item.valorUnitario)}</td>
                <td style={{...s.td, textAlign: "right", whiteSpace: "nowrap", fontWeight: 700, color: "#202326"}}>
                  {formatoMoneda(Number(item.cantidad || 0) * Number(item.valorUnitario || 0))}
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td colSpan="5" style={{...s.td, textAlign: "center"}}>No hay actividades registradas.</td></tr>
            )}
          </tbody>
        </table>
      </section>

      {/* Liquidación de costos */}
      <section style={s.costSection}>
        <div style={s.costIntro}>
          <div style={s.sectionHeading}>
            <span style={s.sectionNumber}>02</span>
            <span style={s.sectionTitle}>RESUMEN ECONÓMICO</span>
          </div>
        </div>

        <div style={s.costTable}>
          <div style={s.costRow}><span>Costo directo (subtotal)</span><strong>{formatoMoneda(subtotal)}</strong></div>
          <div style={s.costRow}><span>Administración</span><strong>{formatoMoneda(administracion)}</strong></div>
          <div style={s.costRow}><span>Imprevistos</span><strong>{formatoMoneda(imprevistos)}</strong></div>
          <div style={s.costRow}><span>Utilidad</span><strong>{formatoMoneda(utilidad)}</strong></div>
          <div style={{...s.costRow, borderBottom: "none"}}><span>IVA sobre utilidad</span><strong>{formatoMoneda(iva)}</strong></div>
          <div style={s.grandTotal}>
            <div>
              <div style={s.grandTotalLabel}>VALOR TOTAL DE LA PROPUESTA</div>
              <div style={s.currencyNote}>Valores expresados en pesos colombianos (COP)</div>
            </div>
            <div style={s.grandTotalValue}>{formatoMoneda(totalGeneral)}</div>
          </div>
        </div>
      </section>

      {/* Condiciones comerciales existentes */}
      <section style={s.conditionsSection}>
        <div style={s.sectionHeading}>
          <span style={s.sectionNumber}>03</span>
          <span style={s.sectionTitle}>CONDICIONES TÉCNICAS Y COMERCIALES</span>
          <span style={s.sectionLine} />
        </div>

        <div style={s.conditionTable}>
          <div style={s.conditionRow}>
            <span style={s.conditionLabel}>VALIDEZ DE LA OFERTA</span>
            <span style={s.conditionValue}>15 días calendario a partir de la fecha.</span>
          </div>
          <div style={s.conditionRow}>
            <span style={s.conditionLabel}>GARANTÍA</span>
            <span style={s.conditionValue}>{mostrar(garantia || "12 meses en estabilidad de obra civil.")}</span>
          </div>
          <div style={s.conditionRow}>
            <span style={s.conditionLabel}>TIEMPO DE EJECUCIÓN</span>
            <span style={s.conditionValue}>{mostrar(tiempoEntrega || "A convenir según acta de inicio.")}</span>
          </div>
        </div>

        {observaciones && (
          <div style={s.observations}>
            <div style={s.conditionLabel}>OBSERVACIONES ADICIONALES</div>
            <div style={s.observationsText}>{observaciones}</div>
          </div>
        )}
      </section>

      <footer style={s.footer}>
        <div style={s.footerRule} />
        
        <div style={s.footerCompany}>CONSTRUCCIONES TGP S.A.S. · DE LA IDEA A LA OBRA</div>
      </footer>
    </div>
  )
}

const s = {
  page: {
    width: "794px",
    minHeight: "1123px",
    margin: "0 auto",
    padding: "42px 48px 34px",
    position: "relative",
    overflow: "visible",
    background: "#FFFFFF",
    color: "#25292D",
    fontFamily: "'Open Sans', Arial, sans-serif",
    fontSize: "10px",
    lineHeight: 1.5,
    boxSizing: "border-box"
  },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "20px" },
  headerLeft: { display: "flex", alignItems: "center", gap: "13px", width: "64%", minWidth: 0 },
  logo: { width: "66px", height: "66px", objectFit: "contain", flexShrink: 0 },
  companyBlock: { minWidth: 0 },
  companyName: { color: "#17191B", fontSize: "16px", lineHeight: 1.2, fontWeight: 800, letterSpacing: "-0.45px", whiteSpace: "nowrap" },
  companySuffix: { fontWeight: 600, fontSize: "13px" },
  companyDescriptor: { marginTop: "4px", color: "#8B7200", fontSize: "6.7px", fontWeight: 700, letterSpacing: "0.45px" },
  companyData: { display: "flex", flexDirection: "column", gap: "2px", marginTop: "8px", color: "#697078", fontSize: "7px" },
  headerRight: { width: "34%", textAlign: "right" },
  documentEyebrow: { color: "#8B9299", fontSize: "6.5px", fontWeight: 700, letterSpacing: "1.1px" },
  documentTitle: { marginTop: "1px", color: "#17191B", fontSize: "27px", fontWeight: 800, lineHeight: 1.15, letterSpacing: "-0.8px" },
  documentNumber: { marginTop: "7px", color: "#25292D", fontSize: "11px", fontWeight: 700, letterSpacing: "0.4px" },
  documentDate: { marginTop: "3px", color: "#697078", fontSize: "7.5px" },
  yellowRule: { height: "3px", marginTop: "18px", marginBottom: "23px", background: "#E5C52E" },
  clientSection: { marginBottom: "25px" },
  kicker: { color: "#8B9299", fontSize: "7px", fontWeight: 700, letterSpacing: "1.15px" },
  clientName: { marginTop: "3px", marginBottom: "10px", color: "#17191B", fontSize: "17px", fontWeight: 700, letterSpacing: "-0.3px" },
  clientGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", borderTop: "1px solid #BFC4C9", borderBottom: "1px solid #BFC4C9" },
  clientCell: { display: "flex", flexDirection: "column", gap: "3px", padding: "8px 10px 8px 0", minHeight: "42px", borderBottom: "1px solid #E7E9EB" },
  fieldLabel: { color: "#8B9299", fontSize: "6.4px", fontWeight: 700, letterSpacing: "0.7px" },
  fieldValue: { color: "#343A40", fontSize: "8.5px", fontWeight: 600, overflowWrap: "anywhere" },
  itemsSection: { marginBottom: "22px" },
  sectionHeading: { display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px" },
  sectionNumber: { color: "#A18400", fontSize: "8px", fontWeight: 800, letterSpacing: "0.5px" },
  sectionTitle: { color: "#30363C", fontSize: "8px", fontWeight: 800, letterSpacing: "0.8px" },
  sectionLine: { flex: 1, height: "1px", background: "#D9DDE0", marginLeft: "4px" },
  table: { width: "100%", borderCollapse: "collapse", tableLayout: "fixed" },
  th: { padding: "9px 7px", background: "#292D31", color: "#FFFFFF", borderTop: "2px solid #E5C52E", fontSize: "6.8px", fontWeight: 700, letterSpacing: "0.25px" },
  td: { padding: "9px 7px", borderBottom: "1px solid #E0E3E6", color: "#4A5158", fontSize: "7.8px", verticalAlign: "top", lineHeight: 1.5 },
  description: { color: "#292F34", fontWeight: 600, overflowWrap: "anywhere" },
  itemCount: { display: "flex", justifyContent: "flex-end", padding: "6px 2px", color: "#858C93", fontSize: "6.3px", fontWeight: 700, letterSpacing: "0.55px" },
  costSection: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "18px", marginBottom: "23px" },
  costIntro: { width: "37%" },
  costNote: { margin: "6px 0 0", color: "#7A828A", fontSize: "7.5px", lineHeight: 1.6 },
  costTable: { width: "59%", borderTop: "1px solid #C9CDD1", borderBottom: "1px solid #C9CDD1" },
  costRow: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", padding: "6px 8px", borderBottom: "1px solid #E8EAEC", color: "#656D75", fontSize: "7.7px" },
  grandTotal: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", marginTop: "5px", padding: "11px 10px", background: "#25292D", borderLeft: "3px solid #E5C52E" },
  grandTotalLabel: { color: "#E5C52E", fontSize: "7.2px", fontWeight: 800, letterSpacing: "0.4px" },
  currencyNote: { marginTop: "3px", color: "#C2C7CC", fontSize: "6px" },
  grandTotalValue: { color: "#FFFFFF", fontSize: "12px", fontWeight: 800, whiteSpace: "nowrap" },
  conditionsSection: { marginTop: "8px" },
  conditionTable: { borderTop: "1px solid #C9CDD1", borderBottom: "1px solid #C9CDD1" },
  conditionRow: { display: "grid", gridTemplateColumns: "145px 1fr", gap: "12px", padding: "7px 0", borderBottom: "1px solid #E8EAEC" },
  conditionLabel: { color: "#858C93", fontSize: "6.5px", fontWeight: 700, letterSpacing: "0.55px" },
  conditionValue: { color: "#41484F", fontSize: "7.8px" },
  observations: { marginTop: "11px" },
  observationsText: { marginTop: "4px", padding: "8px 0", borderTop: "1px solid #E5E8EA", color: "#555D65", fontSize: "7.8px", lineHeight: 1.55, whiteSpace: "pre-line" },
  footer: { marginTop: "27px", textAlign: "center" },
  footerRule: { height: "1px", marginBottom: "9px", background: "#E5C52E" },
  footerPhrase: { color: "#454C53", fontSize: "7px", fontWeight: 700, letterSpacing: "1px" },
  footerCompany: { marginTop: "3px", color: "#9AA1A8", fontSize: "6px", letterSpacing: "0.5px" }
}

export default CotizacionPDF
