import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useProducts } from '../context/ProductsContext';
import { useFavorites } from '../context/FavoritesContext';
import { FILTROS_CATALOGO } from '../data/opciones';
import { filtrarProductos, normalizar } from '../utils/productUtils';
import { ordenarFavoritosPrimero } from '../utils/favoritesUtils';
import CategoryFilterBar from '../components/molecules/CategoryFilterBar';
import SearchBox from '../components/molecules/SearchBox';
import ProductGrid from '../components/organisms/ProductGrid';
import '../styles/estilosproductos.css';

export default function Catalog() {
  const { productos, cargando, error, recargarProductos } = useProducts();
  const { favoritos } = useFavorites();
  const [searchParams] = useSearchParams();

  // Si la URL trae ?categoria=..., el catálogo parte con ese filtro activo
  const filtroDesdeUrl = () => {
    const categoria = normalizar(searchParams.get('categoria') ?? '');
    const filtro = FILTROS_CATALOGO.find((f) => f.categorias?.includes(categoria));
    return filtro ? filtro.valor : 'todos';
  };

  // Estados de la barra de herramientas
  const [filtroActivo, setFiltroActivo] = useState(filtroDesdeUrl);
  const [busqueda, setBusqueda] = useState('');

  // Estado derivado: se filtra el arreglo y luego los favoritos pasan al principio
  const filtro = FILTROS_CATALOGO.find((f) => f.valor === filtroActivo);
  const productosFiltrados = filtrarProductos(productos, filtro, busqueda);
  const productosOrdenados = ordenarFavoritosPrimero(productosFiltrados, favoritos);

  // Texto del contador según el estado de la carga
  let textoContador = `${productosOrdenados.length} productos encontrados`;
  if (productosOrdenados.length === 1) textoContador = '1 producto encontrado';
  if (cargando) textoContador = 'Cargando productos...';
  if (error) textoContador = 'No se pudo cargar el catálogo';

  return (
    <>
      <section className="catalogo-hero">
        <div className="contenedor-catalogo-hero">
          <span className="etiqueta">Catálogo Sonido Vivo</span>
          <h1>Encuentra tu próximo instrumento</h1>
          <p className="descripcion-hero">Explora nuestra colección de guitarras, teclados, baterías y equipos de audio profesional. Filtra por categoría o busca directamente por nombre.</p>

          <div className="barra-herramientas-integrada">
            <CategoryFilterBar filtros={FILTROS_CATALOGO} activo={filtroActivo} onChange={setFiltroActivo} />
            <SearchBox value={busqueda} onChange={setBusqueda} />
          </div>

          <p className="contador-resultados" id="contador-resultados" aria-live="polite">
            {textoContador}
          </p>
        </div>
      </section>

      {cargando && (
        <section id="catalogo" aria-label="Cargando productos">
          <div className="grid-productos">
            <div className="sin-resultados">
              <span>⏳</span>
              <p>Cargando productos...</p>
            </div>
          </div>
        </section>
      )}

      {!cargando && error && (
        <section id="catalogo" aria-label="Error al cargar productos">
          <div className="grid-productos">
            <div className="sin-resultados">
              <span>⚠️</span>
              <p>{error}</p>
              <button type="button" className="btn-primario" onClick={recargarProductos}>Reintentar</button>
            </div>
          </div>
        </section>
      )}

      {!cargando && !error && <ProductGrid productos={productosOrdenados} />}
    </>
  );
}