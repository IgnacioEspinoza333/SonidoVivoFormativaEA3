import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductsContext';
import { calcularTotal } from '../utils/cartUtils';
import ventaService from '../services/ventaService';
import { mensajeDeError } from '../services/api';
import CartTable from '../components/organisms/CartTable';
import CartActions from '../components/organisms/CartActions';
import CheckoutForm from '../components/organisms/CheckoutForm';
import OrderConfirmation from '../components/organisms/OrderConfirmation';
import '../styles/estilosindex.css';
import '../styles/estiloscompra.css';
import '../styles/estiloslogin.css';

export default function CartAndCheckout() {
  const { carrito, vaciarCarrito, limpiarCarrito, eliminarProducto, actualizarCantidad } = useCart();
  const { recargarProductos } = useProducts();
  const navigate = useNavigate();

  // El pedido existe solo tras pagar.
  const [pedido, setPedido] = useState(null);
  // Estado de la petición al servidor
  const [enviando, setEnviando] = useState(false);
  const [errorCompra, setErrorCompra] = useState('');

  const total = calcularTotal(carrito);

  // Tras el pago exitoso, vuelve al inicio después de unos segundos
  useEffect(() => {
    if (!pedido) return undefined;
    const temporizador = setTimeout(() => navigate('/'), 4000);
    return () => clearTimeout(temporizador);
  }, [pedido, navigate]);

  // Envía la compra al backend. Si no hay stock suficiente (u otro problema), el carrito se conserva
  const confirmarCompra = async (datos) => {
    setEnviando(true);
    setErrorCompra('');
    try {
      const respuesta = await ventaService.comprar(datos, carrito);
      // El resumen usa los montos que calculó el servidor
      setPedido({
        total: respuesta.total,
        unidades: respuesta.unidades,
        entrega: datos.entrega,
        email: datos.email,
      });
      limpiarCarrito();
      // El stock cambió: se vuelve a pedir el catálogo para que se vea actualizado
      recargarProductos();
    } catch (error) {
      setErrorCompra(mensajeDeError(error));
    } finally {
      setEnviando(false);
    }
  };

  if (pedido) {
    return (
      <section id="contenido-compra">
        <OrderConfirmation pedido={pedido} />
      </section>
    );
  }

  if (carrito.length === 0) {
    return (
      <section id="contenido-compra">
        <h2>Tu Carrito de Compras</h2>
        <div className="carrito-vacio-bloque">
          <p className="carrito-vacio-texto">Tu carrito está actualmente vacío.</p>
          <Link to="/productos" className="btn-primario btn-ir-catalogo">Ir al Catálogo</Link>
        </div>
      </section>
    );
  }

  return (
    <section id="contenido-compra">
      <h2>Tu Carrito de Compras</h2>
      <div className="contenedor-checkout">
        <div id="contenedor-carrito">
          <CartTable carrito={carrito} onCantidad={actualizarCantidad} onEliminar={eliminarProducto} />
          <CartActions total={total} onVaciar={vaciarCarrito} />
        </div>
        <CheckoutForm onConfirmar={confirmarCompra} enviando={enviando} error={errorCompra} />
      </div>
    </section>
  );
}