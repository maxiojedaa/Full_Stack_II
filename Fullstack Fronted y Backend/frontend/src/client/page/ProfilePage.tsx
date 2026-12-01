import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PedidoService, type PedidoResponseDTO } from '../../services/pedido_services';

interface DireccionEnvio {
  calleNumero: string;
  comuna: string;
  ciudadRegion: string;
  referencia: string;
}

interface DatosSesionUsuario {
  id: string | null;
  nombre: string;
  email: string;
  rol: string;
}

const DIRECCION_VACIA: DireccionEnvio = {
  calleNumero: '',
  comuna: '',
  ciudadRegion: '',
  referencia: '',
};

const parsearJsonSeguro = (valor: string | null): Record<string, any> | null => {
  if (!valor) return null;
  try {
    const parsed = JSON.parse(valor);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
};

const decodificarJwtSeguro = (token: string | null): Record<string, any> | null => {
  if (!token || token.split('.').length !== 3) return null;
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(json);
  } catch {
    try {
      const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(base64));
    } catch {
      return null;
    }
  }
};

const obtenerDatosSesion = (): DatosSesionUsuario => {
  const fuentesObjeto = [
    parsearJsonSeguro(localStorage.getItem('usuario')),
    parsearJsonSeguro(localStorage.getItem('user')),
    parsearJsonSeguro(localStorage.getItem('authUser')),
    parsearJsonSeguro(localStorage.getItem('sesionUsuario')),
  ].filter(Boolean) as Record<string, any>[];

  const payloadToken = decodificarJwtSeguro(localStorage.getItem('token'));

  const idCandidato =
    localStorage.getItem('usuarioId') ||
    fuentesObjeto
      .map((o) => o.id ?? o.usuario?.id ?? o.user?.id)
      .find((v) => v !== undefined && v !== null) ||
    payloadToken?.id ||
    payloadToken?.usuarioId ||
    null;

  const emailCandidato =
    localStorage.getItem('usuarioEmail') ||
    localStorage.getItem('email') ||
    fuentesObjeto
      .map((o) => o.email ?? o.correo ?? o.usuario?.email ?? o.user?.email)
      .find((v) => typeof v === 'string' && v.trim().length > 0) ||
    (typeof payloadToken?.email === 'string' && payloadToken.email.trim().length > 0
      ? payloadToken.email
      : typeof payloadToken?.sub === 'string' && payloadToken.sub.includes('@')
      ? payloadToken.sub
      : '');

  const nombreCandidato =
    localStorage.getItem('usuarioNombre') ||
    localStorage.getItem('nombre') ||
    fuentesObjeto
      .map((o) => o.nombre ?? o.name ?? o.nombreCompleto ?? o.usuario?.nombre ?? o.user?.nombre)
      .find((v) => typeof v === 'string' && v.trim().length > 0) ||
    (typeof payloadToken?.nombre === 'string' && payloadToken.nombre.trim().length > 0
      ? payloadToken.nombre
      : typeof payloadToken?.name === 'string' && payloadToken.name.trim().length > 0
      ? payloadToken.name
      : '');

  const nombreFinal =
    (typeof nombreCandidato === 'string' && nombreCandidato.trim()) ||
    (emailCandidato ? emailCandidato.split('@')[0] : 'Usuario');

  const rolCandidato =
    localStorage.getItem('usuarioRol') ||
    localStorage.getItem('rol') ||
    fuentesObjeto
      .map((o) => o.rol ?? o.role ?? o.usuario?.rol ?? o.user?.rol)
      .find((v) => typeof v === 'string' && v.trim().length > 0) ||
    payloadToken?.rol ||
    payloadToken?.role ||
    'USUARIO';

  return {
    id:
      idCandidato !== null && idCandidato !== undefined && String(idCandidato).trim() !== ''
        ? String(idCandidato).trim()
        : null,
    nombre: String(nombreFinal).trim(),
    email: String(emailCandidato || '').trim(),
    rol: String(rolCandidato).trim(),
  };
};

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();

  const [sesion] = useState<DatosSesionUsuario>(() => obtenerDatosSesion());
  const storageKeyDireccion = `pixelToysDireccion_${sesion.id || sesion.email || 'default'}`;

  // --- Estado persistido vs borrador de Dirección de Envío ---
  const [direccionGuardada, setDireccionGuardada] = useState<DireccionEnvio>(DIRECCION_VACIA);
  const [direccion, setDireccion] = useState<DireccionEnvio>(DIRECCION_VACIA);
  const [guardandoDireccion, setGuardandoDireccion] = useState(false);
  const [mensajeDireccion, setMensajeDireccion] = useState<{
    tipo: 'exito' | 'error';
    texto: string;
  } | null>(null);

  // --- Estado de Compras Realizadas ---
  const [pedidos, setPedidos] = useState<PedidoResponseDTO[]>([]);
  const [cargandoPedidos, setCargandoPedidos] = useState(true);
  const [errorPedidos, setErrorPedidos] = useState<string | null>(null);

  useEffect(() => {
    const guardada = localStorage.getItem(storageKeyDireccion);
    if (guardada) {
      try {
        const parsed = { ...DIRECCION_VACIA, ...JSON.parse(guardada) };
        setDireccionGuardada(parsed);
        setDireccion(parsed);
      } catch {
        setDireccionGuardada(DIRECCION_VACIA);
        setDireccion(DIRECCION_VACIA);
      }
    } else {
      setDireccionGuardada(DIRECCION_VACIA);
      setDireccion(DIRECCION_VACIA);
    }
  }, [storageKeyDireccion]);

  useEffect(() => {
    let activo = true;

    const cargarCompras = async () => {
      setCargandoPedidos(true);
      setErrorPedidos(null);

      if (!sesion.id || Number.isNaN(Number(sesion.id))) {
        if (activo) {
          setPedidos([]);
          setErrorPedidos('No se pudo identificar el ID del usuario en la sesión actual.');
          setCargandoPedidos(false);
        }
        return;
      }

      try {
        const data = await PedidoService.obtenerPedidosPorUsuario(Number(sesion.id));
        if (activo) {
          const ordenados = Array.isArray(data)
            ? [...data].sort((a, b) => (b.id ?? 0) - (a.id ?? 0))
            : [];
          setPedidos(ordenados);
        }
      } catch (err) {
        console.error('Error al obtener compras del usuario:', err);
        if (activo) {
          setPedidos([]);
          setErrorPedidos('No se pudieron cargar tus compras realizadas en este momento.');
        }
      } finally {
        if (activo) {
          setCargandoPedidos(false);
        }
      }
    };

    cargarCompras();

    return () => {
      activo = false;
    };
  }, [sesion.id]);

  const handleGuardarDireccion = (e: React.FormEvent) => {
    e.preventDefault();
    setGuardandoDireccion(true);
    setMensajeDireccion(null);

    // Si el usuario deja un campo vacío al editar, conserva lo que ya estaba guardado
    const calleLimpia = direccion.calleNumero.trim() || direccionGuardada.calleNumero;
    const comunaLimpia = direccion.comuna.trim() || direccionGuardada.comuna;
    const ciudadLimpia = direccion.ciudadRegion.trim() || direccionGuardada.ciudadRegion;
    const referenciaLimpia = direccion.referencia.trim() || direccionGuardada.referencia;

    if (!calleLimpia || !comunaLimpia) {
      setMensajeDireccion({
        tipo: 'error',
        texto: 'Calle y número y Comuna son obligatorios para guardar la dirección.',
      });
      setGuardandoDireccion(false);
      return;
    }

    const actualizada: DireccionEnvio = {
      calleNumero: calleLimpia,
      comuna: comunaLimpia,
      ciudadRegion: ciudadLimpia,
      referencia: referenciaLimpia,
    };

    localStorage.setItem(storageKeyDireccion, JSON.stringify(actualizada));
    setDireccionGuardada(actualizada);
    setDireccion(actualizada);
    setGuardandoDireccion(false);
    setMensajeDireccion({
      tipo: 'exito',
      texto: 'Dirección de envío guardada correctamente.',
    });
  };

  const handleLimpiarDireccion = () => {
    localStorage.removeItem(storageKeyDireccion);
    setDireccionGuardada(DIRECCION_VACIA);
    setDireccion(DIRECCION_VACIA);
    setMensajeDireccion({
      tipo: 'exito',
      texto: 'Dirección eliminada.',
    });
  };

  const formatearFecha = (fechaIso?: string) => {
    if (!fechaIso) return '—';
    const fecha = new Date(fechaIso);
    if (Number.isNaN(fecha.getTime())) return fechaIso;
    return fecha.toLocaleDateString('es-CL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const renderBadgeEstado = (estado?: string) => {
    const normalizado = (estado || 'CONFIRMADO').toUpperCase();
    let bg = '#dcfce7';
    let color = '#16a34a';

    if (normalizado.includes('CANCEL')) {
      bg = '#fee2e2';
      color = '#dc2626';
    } else if (normalizado.includes('PEND')) {
      bg = '#fef3c7';
      color = '#d97706';
    }

    return (
      <span
        style={{
          backgroundColor: bg,
          color,
          padding: '3px 9px',
          borderRadius: '6px',
          fontWeight: 'bold',
          fontSize: '0.82rem',
          display: 'inline-block',
        }}
      >
        {estado || 'Confirmado'}
      </span>
    );
  };

  const tieneDireccionGuardada = Boolean(
    direccionGuardada.calleNumero || direccionGuardada.comuna
  );

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', fontFamily: 'sans-serif', color: '#1e293b' }}>
      {/* --- BARRA SUPERIOR --- */}
      <header
        style={{
          backgroundColor: '#ffffff',
          padding: '15px 30px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        }}
      >
        <div
          style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}
          onClick={() => navigate('/catalogo')}
        >
          <img src="/Img/LogoPixelToysIII.png" alt="Pixel & Toys" style={{ height: '36px', objectFit: 'contain' }} />
          <span style={{ fontWeight: 'bold', fontSize: '1.2rem', color: '#0f172a' }}>PIXEL & TOYS</span>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>        
          <button
            type="button"
            onClick={() => navigate('/catalogo')}
            style={{
              backgroundColor: '#2563eb',
              color: '#fff',
              border: 'none',
              padding: '8px 16px',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: '600',
            }}
          >
            ← Volver al Catálogo
          </button>
        </div>
      </header>

      {/* --- CONTENIDO PRINCIPAL --- */}
      <main style={{ maxWidth: '960px', margin: '36px auto', padding: '0 20px', display: 'flex', flexDirection: 'column', gap: '28px' }}>
        {/* Tarjeta de Información Personal */}
        <section
          style={{
            backgroundColor: '#ffffff',
            padding: '28px',
            borderRadius: '12px',
            boxShadow: '0 4px 6px -1px rgba(0,0,0,0.08)',
          }}
        >
          <h2 style={{ marginTop: 0, marginBottom: '18px', color: '#1e293b', borderBottom: '2px solid #f1f5f9', paddingBottom: '10px' }}>
            👤 Perfil de Usuario
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '1rem' }}>
            <p style={{ margin: 0 }}><strong>Nombre:</strong> {sesion.nombre}</p>
            <p style={{ margin: 0 }}><strong>Correo electrónico:</strong> {sesion.email || 'No disponible'}</p>
            <p style={{ margin: 0 }}>    
            </p>
          </div>
        </section>

        {/* Apartado de Dirección de Envío */}
        <section
          style={{
            backgroundColor: '#ffffff',
            padding: '28px',
            borderRadius: '12px',
            boxShadow: '0 4px 6px -1px rgba(0,0,0,0.08)',
          }}
        >
          <h3 style={{ marginTop: 0, marginBottom: '16px', color: '#1e293b' }}>
            📍 Dirección de Envío
          </h3>

          {tieneDireccionGuardada && (
            <div
              style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                padding: '12px 16px',
                marginBottom: '18px',
                fontSize: '0.92rem',
              }}
            >
              <strong>Dirección actual:</strong>{' '}
              {[
                direccionGuardada.calleNumero,
                direccionGuardada.comuna,
                direccionGuardada.ciudadRegion,
              ]
                .filter(Boolean)
                .join(', ')}
              {direccionGuardada.referencia ? ` — Ref.: ${direccionGuardada.referencia}` : ''}
            </div>
          )}

          <form onSubmit={handleGuardarDireccion} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '5px' }}>
                Calle y Número *
              </label>
              <input
                type="text"
                placeholder="Ej. Av. O'Higgins 1234, Depto 4B"
                value={direccion.calleNumero}
                onChange={(e) => setDireccion({ ...direccion, calleNumero: e.target.value })}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e0', fontSize: '0.95rem', boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '5px' }}>
                  Comuna *
                </label>
                <input
                  type="text"
                  placeholder="Ej. Concepción"
                  value={direccion.comuna}
                  onChange={(e) => setDireccion({ ...direccion, comuna: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e0', fontSize: '0.95rem', boxSizing: 'border-box' }}
                />
              </div>

            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '5px' }}>
                Referencia de entrega (opcional)
              </label>
              <input
                type="text"
                placeholder="Ej. Casa esquina, portón negro"
                value={direccion.referencia}
                onChange={(e) => setDireccion({ ...direccion, referencia: e.target.value })}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e0', fontSize: '0.95rem', boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px', marginTop: '4px' }}>
              <button
                type="submit"
                disabled={guardandoDireccion}
                style={{
                  backgroundColor: '#2563eb',
                  color: '#fff',
                  border: 'none',
                  padding: '10px 18px',
                  borderRadius: '8px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                }}
              >
                {guardandoDireccion ? 'Guardando...' : 'Guardar Dirección'}
              </button>

              {tieneDireccionGuardada && (
                <button
                  type="button"
                  onClick={handleLimpiarDireccion}
                  style={{
                    backgroundColor: '#ffffff',
                    color: '#dc2626',
                    border: '1px solid #fca5a5',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    fontWeight: '600',
                    cursor: 'pointer',
                  }}
                >
                  Borrar Dirección
                </button>
              )}

              {mensajeDireccion && (
                <span
                  style={{
                    fontSize: '0.9rem',
                    fontWeight: 600,
                    color: mensajeDireccion.tipo === 'exito' ? '#15803d' : '#b91c1c',
                  }}
                >
                  {mensajeDireccion.texto}
                </span>
              )}
            </div>
          </form>
        </section>

        {/* Apartado de Compras Realizadas */}
        <section
          style={{
            backgroundColor: '#ffffff',
            padding: '28px',
            borderRadius: '12px',
            boxShadow: '0 4px 6px -1px rgba(0,0,0,0.08)',
          }}
        >
          <h3 style={{ marginTop: 0, marginBottom: '20px', color: '#1e293b' }}>
            📦 Mis Compras Realizadas
          </h3>

          {cargandoPedidos ? (
            <p style={{ color: '#64748b', margin: 0 }}>Cargando tus compras...</p>
          ) : errorPedidos ? (
            <p style={{ color: '#dc2626', margin: 0 }}>{errorPedidos}</p>
          ) : pedidos.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px 12px', color: '#64748b' }}>
              <p style={{ marginTop: 0 }}>Aún no tienes compras registradas.</p>
              <button
                type="button"
                onClick={() => navigate('/catalogo')}
                style={{
                  backgroundColor: '#2563eb',
                  color: '#fff',
                  border: 'none',
                  padding: '9px 16px',
                  borderRadius: '8px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                Explorar Catálogo
              </button>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f1f5f9', textAlign: 'left', borderBottom: '2px solid #cbd5e1' }}>
                    <th style={{ padding: '12px', fontSize: '0.9rem' }}>N° Pedido</th>
                    <th style={{ padding: '12px', fontSize: '0.9rem' }}>Fecha</th>
                    <th style={{ padding: '12px', fontSize: '0.9rem' }}>Productos</th>
                    <th style={{ padding: '12px', fontSize: '0.9rem' }}>Total Pagado</th>
                    <th style={{ padding: '12px', fontSize: '0.9rem' }}>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {pedidos.map((pedido) => {
                    const resumenItems =
                      pedido.items && pedido.items.length > 0
                        ? pedido.items
                            .map((item) => `${item.nombreProducto} (x${item.cantidad})`)
                            .join(', ')
                        : 'Sin detalle de ítems';

                    return (
                      <tr key={pedido.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                        <td style={{ padding: '12px', fontSize: '0.9rem', fontWeight: 600 }}>
                          #{pedido.id}
                        </td>
                        <td style={{ padding: '12px', fontSize: '0.9rem', color: '#475569' }}>
                          {formatearFecha(pedido.fechaCreacion)}
                        </td>
                        <td style={{ padding: '12px', fontSize: '0.9rem' }}>
                          {resumenItems}
                        </td>
                        <td style={{ padding: '12px', fontSize: '0.9rem', fontWeight: 'bold', color: '#0f172a' }}>
                          ${Number(pedido.total || 0).toLocaleString('es-CL')}
                        </td>
                        <td style={{ padding: '12px', fontSize: '0.9rem' }}>
                          {renderBadgeEstado(pedido.estado)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};