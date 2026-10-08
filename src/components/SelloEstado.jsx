import "./SelloEstado.css"

function SelloEstado({ estado, fechaPago }) {
  if (estado === "pagada") {
    return (
      <div className="sello-estado sello-pagada">
        <div className="sello-texto">
          <strong>PAGADA</strong>

          {fechaPago && (
            <span>
              {new Date(fechaPago).toLocaleDateString("es-CO", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </span>
          )}
        </div>
      </div>
    )
  }

  if (estado === "anulada") {
    return (
      <div className="sello-estado sello-anulada">
        <div className="sello-texto">
          <strong>ANULADA</strong>
        </div>
      </div>
    )
  }

  return null
}

export default SelloEstado