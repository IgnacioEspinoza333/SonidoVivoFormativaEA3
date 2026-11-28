import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useProducts } from '../context/ProductsContext';
import { mensajeDeError } from '../services/api';
import ProductForm from '../components/organisms/ProductForm';
import ProductTable from '../components/organisms/ProductTable';
import FieldError from '../components/atoms/FieldError';
import '../styles/estilosindex.css';
import '../styles/estiloscompra.css';
import '../styles/estiloslogin.css';
import '../styles/estilospanel.css';
import { nombreCompleto } from '../utils/userUtils';

export default function Dashboard() {
  const { usuario } = useAuth();
  const { productos, cargando, error, recargarProductos, agregarProducto, actualizarProducto, eliminarProducto } = useProducts();
  const [productoEditando, setProductoEditando] = useState(null);
  // Error al eliminar (por ejemplo, sin permiso o sin conexión)
  const [errorEliminar, setErrorEliminar] = useState('');

  const confirmarEliminar = async (producto) => {
    if (!window.confirm(`¿Eliminar "${producto.nombre}" del catálogo?`)) return;
    setErrorEliminar('');
    try {
      await eliminarProducto(producto.id);
      // Si justo se estaba editando ese producto, se vuelve al formulario de creación
      if (productoEditando?.id === producto.id) setProductoEditando(null);
    } catch (e) {
      setErrorEliminar(mensajeDeError(e));
    }
  };

  // Si el servidor rechaza los cambios, el error sube al formulario y este sigue abierto
  const guardarCambios = async (datos) => {
    await actualizarProducto(productoEditando.id, datos);
    setProductoEditando(null);
  };

  return (
    <section id="contenido-panel">
      <h2>Panel de Control</h2>
      <p className="panel-subtitulo">
        Hola, {nombreCompleto(usuario)}. Los cambios que hagas aquí se guardan en la base de datos de la tienda.
      </p>

      <div className="panel-layout">
        <div className="panel-tarjeta">
          <h3>{productoEditando ? 'Editar producto' : 'Nuevo producto'}</h3>
          <ProductForm
            key={productoEditando?.id ?? 'nuevo'}
            producto={productoEditando}
            onCrear={agregarProducto}
            onGuardar={guardarCambios}
            onCancelar={() => setProductoEditando(null)}
          />
        </div>

        <div className="panel-tarjeta">
          <h3>Catálogo actual <span className="panel-contador">({productos.length})</span></h3>

          {errorEliminar && <div className="error-general"><FieldError mensaje={errorEliminar} /></div>}

          {cargando && <p>Cargando productos...</p>}
          {!cargando && error && (
            <div className="error-general">
              <FieldError mensaje={error} />
              <button type="button" className="btn-secundario-caja" onClick={recargarProductos}>Reintentar</button>
            </div>
          )}
          {!cargando && !error && (
            <ProductTable productos={productos} onEditar={setProductoEditando} onEliminar={confirmarEliminar} />
          )}
        </div>
      </div>
    </section>
  );
}