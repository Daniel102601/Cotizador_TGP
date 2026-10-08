import React from "react"
import SelloEstado from "./SelloEstado"

function CuentaCobroPDF({
  cuenta,
  detalles = [],
  formatoMoneda,
}) {
  if (!cuenta) return null

  const cliente = cuenta.clientes || {}

  const formatearFecha = (fecha) => {
    if (!fecha) return "—"

    const [anio, mes, dia] = fecha.split("-")

    return `${dia}/${mes}/${anio}`
  }

  return (
    <div
      style={{
        width: "794px",
        minHeight: "1123px",
        margin: "0 auto",
        padding: "42px 46px 34px",
        background: "#fff8f8b2",
        color: "#161616",
        boxSizing: "border-box",
        fontFamily:
          "'Helvetica Neue', Helvetica, Arial, sans-serif",
        fontSize: "1px",
        lineHeight: "1.45",
        position: "relative",
      }}
    >
      {/* ======================================================
          ACENTO SUPERIOR
      ====================================================== */}

      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "5px",
          background: "#E5B800",
        }}
      />

      {/* ======================================================
          ENCABEZADO
      ====================================================== */}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          paddingBottom: "22px",
          borderBottom: "1px solid #D9D9D9",
        }}
      >
        {/* Empresa */}

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <img
            src="/logo192.png"
            alt="Construcciones TGP SAS"
            style={{
              width: "68px",
              height: "68px",
              objectFit: "contain",
            }}
          />

          <div>
            <div
              style={{
                fontSize: "18px",
                fontWeight: 800,
                letterSpacing: "0.2px",
                color: "#111111",
              }}
            >
              CONSTRUCCIONES TGP SAS
            </div>

            <div
              style={{
                marginTop: "4px",
                fontSize: "12px",
                color: "#777777",
                letterSpacing: "0.4px",
                textTransform: "uppercase",
              }}
            >
              NIT 901.790.921
            </div>

            <div
              style={{
                marginTop: "7px",
                fontSize: "9px",
                color: "#555555",
              }}
            >
              +57 350 859 8273&nbsp;&nbsp;|&nbsp;&nbsp;+57 301 6872575
            </div>

            <div
              style={{
                marginTop: "2px",
                fontSize: "9px",
                color: "#555555",
              }}
            >
              construccionestgp@gmail.com
            </div>
          </div>
        </div>

        {/* Documento */}

        <div
          style={{
            width: "215px",
            textAlign: "right",
          }}
        >
          <div
            style={{
              fontSize: "10px",
              fontWeight: 700,
              letterSpacing: "1.5px",
              color: "#777777",
              textTransform: "uppercase",
            }}
          >
            Documento de cobro
          </div>

          <div
            style={{
              marginTop: "4px",
              fontSize: "24px",
              lineHeight: 1,
              fontWeight: 900,
              color: "#111111",
              letterSpacing: "-0.5px",
            }}
          >
            CUENTA DE COBRO
          </div>

          <div
            style={{
              marginTop: "14px",
              padding: "10px 13px",
              background: "#111111",
              color: "#ffffff",
              borderLeft: "4px solid #E5B800",
              fontSize: "13px",
              fontWeight: 800,
              letterSpacing: "0.5px",
            }}
          >
            {cuenta.numero}
          </div>
        </div>
      </div>

      {/* ======================================================
          INFORMACIÓN PRINCIPAL
      ====================================================== */}

      <div
        style={{
          marginTop: "25px",
          display: "grid",
          gridTemplateColumns: "1.3fr 0.7fr",
          gap: "18px",
        }}
      >
        {/* Cliente */}

        <div
          style={{
            border: "1px solid #E1E1E1",
            background: "#FAFAFA",
            padding: "16px",
          }}
        >
          <div style={tituloSeccion}>
            INFORMACIÓN DEL CLIENTE
          </div>

          <div
            style={{
              fontSize: "14px",
              fontWeight: 800,
              color: "#111111",
              marginBottom: "10px",
            }}
          >
            {cliente.nombre || "Cliente no registrado"}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              columnGap: "20px",
              rowGap: "6px",
            }}
          >
            <Dato
              etiqueta="Documento / NIT"
              valor={cliente.documento}
            />

            <Dato
              etiqueta="Teléfono"
              valor={cliente.telefono}
            />

            <Dato
              etiqueta="Correo"
              valor={cliente.correo}
            />

            <Dato
              etiqueta="Dirección"
              valor={cliente.direccion}
            />
          </div>
        </div>

        {/* Fechas */}

        <div
          style={{
            border: "1px solid #E1E1E1",
            padding: "16px",
            background: "#ffffff",
          }}
        >
          <div style={tituloSeccion}>
            INFORMACIÓN DEL DOCUMENTO
          </div>

          <InfoFecha
            etiqueta="Fecha de emisión"
            valor={formatearFecha(cuenta.fecha_emision)}
          />

          <InfoFecha
            etiqueta="Fecha límite de pago"
            valor={formatearFecha(cuenta.fecha_vencimiento)}
          />

          <div
            style={{
              marginTop: "12px",
              paddingTop: "10px",
              borderTop: "1px solid #E5E5E5",
            }}
          >
            <div
              style={{
                fontSize: "12px",
                color: "#888888",
                textTransform: "uppercase",
                letterSpacing: "0.6px",
                marginBottom: "3px",
              }}
            >
              Estado
            </div>

            <div
              style={{
                fontSize: "12px",
                fontWeight: 800,
                color:
                  cuenta.estado === "pagada"
                    ? "#A37E00"
                    : cuenta.estado === "anulada"
                    ? "#777777"
                    : "#222222",
                textTransform: "uppercase",
              }}
            >
              {cuenta.estado}
            </div>

            {cuenta.fecha_pago && (
              <div
                style={{
                  marginTop: "4px",
                  fontSize: "12px",
                  color: "#666666",
                }}
              >
                Pagada el {formatearFecha(cuenta.fecha_pago)}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ======================================================
          SELLO
      ====================================================== */}

      {cuenta.estado !== "pendiente" && (
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            marginTop: "10px",
            height: "0px",
            position: "relative",
            zIndex: 5,
          }}
        >
          <div
            style={{
              transform: "scale(0.72)",
              transformOrigin: "top right",
            }}
          >
            <SelloEstado
              estado={cuenta.estado}
              fechaPago={cuenta.fecha_pago}
            />
          </div>
        </div>
      )}

      {/* ======================================================
          CONCEPTO
      ====================================================== */}

      <div
        style={{
          marginTop: "23px",
        }}
      >
        <div style={tituloSeccion}>
          CONCEPTO
        </div>

        <div
          style={{
            padding: "13px 15px",
            borderLeft: "3px solid #E5B800",
            background: "#F7F7F7",
            color: "#333333",
            fontSize: "12px",
          }}
        >
          {cuenta.concepto || "Sin concepto registrado."}
        </div>
      </div>

      {/* ======================================================
          DETALLE DE SERVICIOS
      ====================================================== */}

      <div style={{ marginTop: "24px" }}>
        <div style={tituloSeccion}>
          DETALLE DE SERVICIOS
        </div>

        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            tableLayout: "fixed",
          }}
        >
          <thead>
            <tr>
              <th
                style={{
                  ...thStyle,
                  width: "6%",
                }}
              >
                #
              </th>

              <th
                style={{
                  ...thStyle,
                  width: "38%",
                  textAlign: "left",
                }}
              >
                DESCRIPCIÓN
              </th>

              <th
                style={{
                  ...thStyle,
                  width: "11%",
                }}
              >
                UNIDAD
              </th>

              <th
                style={{
                  ...thStyle,
                  width: "9%",
                }}
              >
                CANT.
              </th>

              <th
                style={{
                  ...thStyle,
                  width: "18%",
                  textAlign: "right",
                }}
              >
                VALOR UNITARIO
              </th>

              <th
                style={{
                  ...thStyle,
                  width: "18%",
                  textAlign: "right",
                }}
              >
                TOTAL
              </th>
            </tr>
          </thead>

          <tbody>
            {detalles.map((detalle, index) => (
              <tr key={detalle.id || index}>
                <td
                  style={{
                    ...tdStyle,
                    textAlign: "center",
                    color: "#777777",
                  }}
                >
                  {String(index + 1).padStart(2, "0")}
                </td>

                <td
                  style={{
                    ...tdStyle,
                    textAlign: "left",
                    fontWeight: 600,
                    color: "#222222",
                  }}
                >
                  {detalle.descripcion}
                </td>

                <td
                  style={{
                    ...tdStyle,
                    textAlign: "center",
                  }}
                >
                  {detalle.unidad || "—"}
                </td>

                <td
                  style={{
                    ...tdStyle,
                    textAlign: "center",
                  }}
                >
                  {detalle.cantidad}
                </td>

                <td
                  style={{
                    ...tdStyle,
                    textAlign: "right",
                  }}
                >
                  {formatoMoneda(detalle.valor_unitario)}
                </td>

                <td
                  style={{
                    ...tdStyle,
                    textAlign: "right",
                    fontWeight: 800,
                    color: "#111111",
                  }}
                >
                  {formatoMoneda(detalle.valor_total)}
                </td>
              </tr>
            ))}

            {detalles.length === 0 && (
              <tr>
                <td
                  colSpan="6"
                  style={{
                    padding: "20px",
                    textAlign: "center",
                    color: "#888888",
                    border: "1px solid #E1E1E1",
                  }}
                >
                  No hay servicios registrados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* ======================================================
          TOTALES
      ====================================================== */}

      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          marginTop: "20px",
        }}
      >
        <div
          style={{
            width: "290px",
            border: "1px solid #DDDDDD",
          }}
        >
          <TotalFila
            etiqueta="Subtotal"
            valor={formatoMoneda(cuenta.subtotal)}
          />

          <TotalFila
            etiqueta="Retención"
            valor={formatoMoneda(cuenta.retencion)}
          />

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "13px 14px",
              background: "#111111",
              color: "#ffffff",
              borderTop: "3px solid #E5B800",
            }}
          >
            <span
              style={{
                fontSize: "12px",
                fontWeight: 800,
                letterSpacing: "0.8px",
              }}
            >
              TOTAL A COBRAR
            </span>

            <strong
              style={{
                fontSize: "16px",
                color: "#F0C400",
              }}
            >
              {formatoMoneda(cuenta.total)}
            </strong>
          </div>
        </div>
      </div>

        {/* ======================================================
            FORMA DE PAGO
        ====================================================== */}

        <div style={{ marginTop: "25px" }}>
          <div style={tituloSeccion}>
            FORMA DE PAGO
          </div>

          <div
            style={{
              border: "1px solid #E1E1E1",
              background: "#FAFAFA",
              padding: "14px 15px",
            }}
          >
            <div
              style={{
                fontSize: "12px",
                color: "#444444",
                lineHeight: "1.5",
                marginBottom: "12px",
              }}
            >
              Los pagos correspondientes a esta cuenta de cobro deberán efectuarse
              exclusivamente mediante consignación o transferencia bancaria a
              cualquiera de las siguientes cuentas autorizadas por
              <strong> CONSTRUCCIONES TGP SAS</strong>:
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "12px",
              }}
            >
              {/* Cuenta 1 */}
              <div
                style={{
                  padding: "11px 13px",
                  background: "#ffffff",
                  border: "1px solid #E5E5E5",
                  borderLeft: "3px solid #E5B800",
                }}
              >
                <div
                  style={{
                    fontSize: "12px",
                    color: "#888888",
                    textTransform: "uppercase",
                    letterSpacing: "0.6px",
                    marginBottom: "5px",
                  }}
                >
                  Bancolombia
                </div>

                <div
                  style={{
                    fontSize: "12px",
                    fontWeight: 800,
                    color: "#222222",
                  }}
                >
                  Cuenta de Ahorros No. 108 0000 7115
                </div>

                <div
                  style={{
                    marginTop: "4px",
                    fontSize: "12px",
                    color: "#666666",
                  }}
                >
                  Titular: <strong>Tiberio Gomez Prieto</strong>
                </div>
              </div>

              {/* Cuenta 2 */}
              <div
                style={{
                  padding: "11px 13px",
                  background: "#ffffff",
                  border: "1px solid #E5E5E5",
                  borderLeft: "3px solid #E5B800",
                }}
              >
                <div
                  style={{
                    fontSize: "12px",
                    color: "#888888",
                    textTransform: "uppercase",
                    letterSpacing: "0.6px",
                    marginBottom: "5px",
                  }}
                >
                  Bancolombia
                </div>

                <div
                  style={{
                    fontSize: "12px",
                    fontWeight: 800,
                    color: "#222222",
                  }}
                >
                  Cuenta de Ahorros No. 053 000087 52
                </div>

                <div
                  style={{
                    marginTop: "4px",
                    fontSize: "12px",
                    color: "#666666",
                  }}
                >
                  Titular: <strong>CONSTRUCCIONES TGP SAS</strong>
                </div>
              </div>
            </div>

            <div
              style={{
                marginTop: "10px",
                paddingTop: "9px",
                borderTop: "1px solid #E5E5E5",
                fontSize: "8px",
                color: "#777777",
                fontStyle: "italic",
              }}
            >
              Se recomienda verificar los datos del titular y de la cuenta antes de
              realizar cualquier transferencia o consignación.
            </div>
          </div>
        </div>


      {/* ======================================================
          OBSERVACIONES
      ====================================================== */}

      <div style={{ marginTop: "25px" }}>
        <div style={tituloSeccion}>
          OBSERVACIONES
        </div>

        <div
          style={{
            minHeight: "46px",
            padding: "11px 13px",
            border: "1px solid #E1E1E1",
            background: "#FCFCFC",
            color: "#555555",
            whiteSpace: "pre-line",
            fontSize: "10px",
          }}
        >
          {cuenta.observaciones || "Sin observaciones."}
        </div>
      </div>

      {/* ======================================================
          FIRMA
      ====================================================== */}

{/* ======================================================
    FIRMA Y AUTORIZACIÓN
====================================================== */}

          <div
            style={{
              marginTop: "48px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
            }}
          >
            {/* Firma */}

            <div
              style={{
                width: "285px",
                textAlign: "center",
              }}
            >
              {/* Simulación de firma manuscrita */}
              <div
                style={{
                  height: "42px",
                  display: "flex",
                  alignItems: "flex-end",
                  justifyContent: "center",
                  fontFamily: "'Brush Script MT', 'Segoe Script', cursive",
                  fontSize: "24px",
                  color: "#333333",
                  fontStyle: "italic",
                  marginBottom: "2px",
                }}
              >
                Tiberio Gomez Prieto
              </div>

              <div
                style={{
                  height: "1px",
                  background: "#222222",
                  width: "100%",
                  marginBottom: "8px",
                }}
              />

              <div
                style={{
                  fontSize: "10px",
                  fontWeight: 800,
                  color: "#222222",
                }}
              >
                Tiberio Gomez Prieto
              </div>

              <div
                style={{
                  marginTop: "2px",
                  fontSize: "8px",
                  color: "#777777",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                }}
              >
                Representante Legal
              </div>
            </div>

            {/* Sello */}

            <div
              style={{
                width: "145px",
                height: "145px",
                border: "2px solid #555555",
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                position: "relative",
                transform: "rotate(-7deg)",
                color: "#555555",
                fontFamily: "Arial, Helvetica, sans-serif",
              }}
            >
              {/* Círculo interior */}

              <div
                style={{
                  position: "absolute",
                  inset: "7px",
                  border: "1px solid #777777",
                  borderRadius: "50%",
                }}
              />

              <div
                style={{
                  position: "relative",
                  zIndex: 2,
                  textAlign: "center",
                  padding: "15px",
                }}
              >
                <div
                  style={{
                    fontSize: "9px",
                    fontWeight: 800,
                    letterSpacing: "1px",
                  }}
                >
                  CONSTRUCCIONES
                </div>

                <div
                  style={{
                    fontSize: "17px",
                    fontWeight: 900,
                    letterSpacing: "2px",
                    marginTop: "1px",
                  }}
                >
                  TGP SAS
                </div>

                <div
                  style={{
                    width: "65px",
                    height: "1px",
                    background: "#777777",
                    margin: "7px auto",
                  }}
                />

                <div
                  style={{
                    fontSize: "8px",
                    fontWeight: 700,
                    letterSpacing: "0.8px",
                  }}
                >
                  AUTORIZADO
                </div>

                <div
                  style={{
                    marginTop: "6px",
                    fontSize: "7px",
                    lineHeight: "1.3",
                  }}
                >
                  Tiberio Gomez Prieto
                </div>

                <div
                  style={{
                    fontSize: "7px",
                    marginTop: "2px",
                  }}
                >
                  Representante Legal
                </div>

                <div
                  style={{
                    fontSize: "6px",
                    marginTop: "4px",
                  }}
                >
                  NIT 901.790.921
                </div>
              </div>
            </div>
          </div>
      {/* ======================================================
          PIE DE PÁGINA
      ====================================================== */}

      <div
        style={{
          position: "absolute",
          left: "46px",
          right: "46px",
          bottom: "22px",
          paddingTop: "10px",
          borderTop: "1px solid #D9D9D9",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: "8px",
          color: "#888888",
        }}
      >
        <div>
          CONSTRUCCIONES TGP SAS
        </div>

        <div
          style={{
            fontWeight: 700,
            letterSpacing: "0.5px",
            color: "#777777",
          }}
        >
          DE LA IDEA A LA OBRA
        </div>

        <div>
          {cuenta.numero}
        </div>
      </div>
    </div>
  )
}

/* ============================================================
   COMPONENTES AUXILIARES
============================================================ */

function Dato({ etiqueta, valor }) {
  return (
    <div>
      <div
        style={{
          fontSize: "8px",
          color: "#888888",
          textTransform: "uppercase",
          letterSpacing: "0.4px",
        }}
      >
        {etiqueta}
      </div>

      <div
        style={{
          marginTop: "1px",
          fontSize: "9px",
          fontWeight: 600,
          color: "#333333",
          overflowWrap: "break-word",
        }}
      >
        {valor || "—"}
      </div>
    </div>
  )
}

function InfoFecha({ etiqueta, valor }) {
  return (
    <div style={{ marginBottom: "12px" }}>
      <div
        style={{
          fontSize: "8px",
          color: "#888888",
          textTransform: "uppercase",
          letterSpacing: "0.5px",
        }}
      >
        {etiqueta}
      </div>

      <div
        style={{
          marginTop: "2px",
          fontSize: "12px",
          fontWeight: 800,
          color: "#222222",
        }}
      >
        {valor}
      </div>
    </div>
  )
}

function TotalFila({ etiqueta, valor }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        padding: "9px 13px",
        borderBottom: "1px solid #E5E5E5",
        fontSize: "10px",
      }}
    >
      <span style={{ color: "#666666" }}>
        {etiqueta}
      </span>

      <strong style={{ color: "#222222" }}>
        {valor}
      </strong>
    </div>
  )
}

/* ============================================================
   ESTILOS
============================================================ */

const tituloSeccion = {
  marginBottom: "9px",
  paddingBottom: "6px",
  borderBottom: "1px solid #DCDCDC",
  fontSize: "9px",
  fontWeight: 800,
  letterSpacing: "1.1px",
  color: "#555555",
}

const thStyle = {
  padding: "9px 7px",
  background: "#171717",
  color: "#F0C400",
  fontSize: "8px",
  fontWeight: 800,
  letterSpacing: "0.5px",
  textAlign: "center",
  borderRight: "1px solid #343434",
}

const tdStyle = {
  padding: "9px 7px",
  borderBottom: "1px solid #E5E5E5",
  fontSize: "9px",
  color: "#555555",
  verticalAlign: "middle",
}

export default CuentaCobroPDF