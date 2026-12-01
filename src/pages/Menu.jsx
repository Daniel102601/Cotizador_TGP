
import { useNavigate } from "react-router-dom";
import logo from "../assets/logo1.png";
import "./Menu.css";

const opciones = [
  {
    titulo: "Cotizador",
    descripcion: "Elabora presupuestos y cotizaciones profesionales.",
    icono: "calculator",
    ruta: "/cotizador",
    numero: "01"
  },
  {
    titulo: "Clientes",
    descripcion: "Administra el directorio de clientes y contactos.",
    icono: "users",
    ruta: "/clientes",
    numero: "02"
  },
  {
    titulo: "Nómina",
    descripcion: "Gestiona empleados y comprobantes de pago.",
    icono: "wallet",
    ruta: "/nomina",
    numero: "03"
  },
  {
    titulo: "Cuentas de cobro",
    descripcion: "Elabora y administra documentos de cobro.",
    icono: "file",
    ruta: "/CuentasCobro",
    numero: "04"
  }
];

function ModuleIcon({ type }) {
  const paths = {
    calculator: (
      <>
        <rect x="4" y="2" width="16" height="20" rx="2" />
        <path d="M8 6h8M8 11h2m4 0h2m-8 4h2m4 0h2m-8 4h2m4 0h2" />
      </>
    ),
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="10" cy="7" r="4" />
        <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
    wallet: (
      <>
        <rect x="3" y="5" width="18" height="15" rx="2" />
        <path d="M3 9h18M16 14h2" />
        <path d="M6 5V3h12v2" />
      </>
    ),
    file: (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <path d="M14 2v6h6M8 13h8m-8 4h8" />
      </>
    )
  };

  return (
    <svg
      width="27"
      height="27"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[type]}
    </svg>
  );
}

function Menu() {
  const navigate = useNavigate();

  return (
    <div className="tgp-container">

      {/* HEADER */}
      <header className="tgp-header">

        <div className="tgp-logo-container">
          <img src={logo} alt="Construcciones TGP" />
        </div>

        <div className="tgp-header-text">
          <span className="tgp-eyebrow">
            CONSTRUCCIONES TGP S.A.S.
          </span>

          <h1>
            Sistema <span>TGP</span>
          </h1>

          <p>
            Plataforma de gestión empresarial
          </p>
        </div>

        <div className="tgp-header-decoration">
          <div className="decoration-line" />
          <span>GESTIÓN · CONTROL · CONSTRUCCIÓN</span>
        </div>

      </header>

      {/* MAIN */}
      <main className="tgp-main">

        <div className="tgp-section-title">
          <div>
            <span className="section-label">
              ÁREA DE TRABAJO
            </span>

            <h2>Menú principal</h2>

            <p>
              Selecciona el módulo al que deseas ingresar.
            </p>
          </div>

          <div className="module-count">
            <strong>04</strong>
            <span>MÓDULOS</span>
          </div>
        </div>

        {/* MODULES */}
        <div className="tgp-grid">

          {opciones.map((opcion) => (
            <button
              key={opcion.ruta}
              className="tgp-card"
              onClick={() => navigate(opcion.ruta)}
            >

              <div className="card-top">

                <div className="card-icon">
                  <ModuleIcon type={opcion.icono} />
                </div>

                <span className="card-number">
                  {opcion.numero}
                </span>

              </div>

              <div className="card-content">
                <h3>{opcion.titulo}</h3>

                <p>{opcion.descripcion}</p>
              </div>

              <div className="card-bottom">
                <span>INGRESAR AL MÓDULO</span>
                <span className="card-arrow">↗</span>
              </div>

              <div className="card-accent" />

            </button>
          ))}

        </div>

      </main>

      {/* FOOTER */}
      <footer className="tgp-footer">
        <div>
          <span className="footer-highlight">CONSTRUCCIONES</span>
          <span> TGP S.A.S.</span>
        </div>

        <span>SISTEMA ADMINISTRATIVO</span>
      </footer>

    </div>
  );
}

export default Menu;
