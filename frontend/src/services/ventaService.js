// Servicio de ventas: envía la compra al backend (Spring Boot) usando Axios.
// La compra es pública: se puede pagar sin iniciar sesión.
import api from './api';

const ventaService = {
  // POST /api/ventas/comprar
  // Recibe los datos del formulario de pago y el carrito. Devuelve { unidades, total, ventas }
  // El total lo calcula el backend (precio x cantidad) y descuenta el stock
  comprar: async (datos, carrito) => {
    const despacho = datos.entrega === 'despacho';
    const cuerpo = {
      comprador: {
        nombre: datos.nombre.trim(),
        apellido: datos.apellido.trim(),
        // El formulario acepta puntos en el RUT, el backend los exige sin puntos
        rut: datos.rut.replace(/\./g, '').trim(),
        email: datos.email.trim(),
        telefono: datos.fono.trim(),
      },
      formaPago: datos.fdepago,
      tipoEntrega: datos.entrega,
      region: despacho ? datos.region : null,
      direccion: despacho ? datos.direccion.trim() : null,
      items: carrito.map((item) => ({ productoId: item.id, cantidad: item.cantidad })),
    };
    const { data } = await api.post('/ventas/comprar', cuerpo);
    return data;
  },
};

export default ventaService;