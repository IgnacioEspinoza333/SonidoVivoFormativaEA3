import { useState, useEffect } from 'react';
import Form from 'react-bootstrap/Form';
import useForm from '../../hooks/useForm';
import { validarProducto } from '../../utils/validators';
import { productoAFormulario } from '../../utils/productUtils';
import { mensajeDeError } from '../../services/api';
import { CATEGORIAS, IMAGEN_POR_DEFECTO } from '../../data/opciones';
import FormField from '../molecules/FormField';
import SelectField from '../molecules/SelectField';
import TextAreaField from '../molecules/TextAreaField';
import AuthButton from '../atoms/AuthButton';
import SuccessMessage from '../atoms/SuccessMessage';
import FieldError from '../atoms/FieldError';

const VALORES_INICIALES = {
  nombre: '', categoria: '', marca: '', precio: '', stock: '', descripcion: '',
};

// Formulario para crear o editar un producto (los cambios se guardan en el backend)
export default function ProductForm({ producto, onCrear, onGuardar, onCancelar }) {
  const editando = Boolean(producto);
  const { values, errors, enviado, handleChange, handleSubmit, reset } = useForm(
    editando ? productoAFormulario(producto) : VALORES_INICIALES,
    validarProducto
  );

  // Nombre del último producto creado (para mostrar el mensaje de éxito)
  const [creado, setCreado] = useState('');
  // Error que devuelve el servidor (sin permiso, datos rechazados, sin conexión...)
  const [errorServidor, setErrorServidor] = useState('');
  // Verdadero mientras se espera la respuesta del servidor
  const [enviando, setEnviando] = useState(false);

  // El mensaje de éxito desaparece solo a los 3 segundos
  useEffect(() => {
    if (!creado) return undefined;
    const temporizador = setTimeout(() => setCreado(''), 3000);
    return () => clearTimeout(temporizador);
  }, [creado]);

  const onValido = async (datos) => {
    setEnviando(true);
    setErrorServidor('');
    try {
      if (editando) {
        await onGuardar(datos);
        return;
      }
      const nuevo = await onCrear(datos);
      setCreado(nuevo.nombre);
      reset();
    } catch (error) {
      setErrorServidor(mensajeDeError(error));
    } finally {
      setEnviando(false);
    }
  };

  const campo = (name) => ({
    id: `producto-${name}`,
    name,
    value: values[name],
    onChange: handleChange,
    error: errors[name],
    validado: enviado,
  });

  return (
    <Form id="form-producto" noValidate onSubmit={handleSubmit(onValido)}>
      <FormField {...campo('nombre')} label="Nombre del producto:" placeholder="Ej: Guitarra Eléctrica Telecaster" />
      <div className="fila-dos-columnas">
        <SelectField {...campo('categoria')} label="Categoría:" opciones={CATEGORIAS} placeholder="Selecciona..." />
        <FormField {...campo('marca')} label="Marca:" placeholder="Ej: Fender" />
      </div>
      <div className="fila-dos-columnas">
        <FormField {...campo('precio')} type="number" label="Precio (CLP):" placeholder="Ej: 349990" />
        <FormField {...campo('stock')} type="number" label="Stock (unidades):" placeholder="Ej: 5" />
      </div>
      <TextAreaField {...campo('descripcion')} label="Descripción:" placeholder="Características principales del producto" />

      <p className="nota-imagen">
        <img src={editando ? producto.imagen : IMAGEN_POR_DEFECTO} alt={editando ? producto.nombre : 'Imagen genérica'} />
        {editando ? 'Se mantiene la imagen actual del producto.' : 'Se asignará una imagen genérica por defecto.'}
      </p>

      {creado && (
        <SuccessMessage id="mensaje-producto-exito">
          ¡El producto "{creado}" fue agregado al catálogo!
        </SuccessMessage>
      )}

      {errorServidor && <div className="error-general"><FieldError mensaje={errorServidor} /></div>}

      <AuthButton id="btn-crear-producto" disabled={enviando}>{editando ? 'Guardar cambios' : 'Agregar Producto'}</AuthButton>
      {editando && <button type="button" className="btn-secundario-caja" onClick={onCancelar}>Cancelar</button>}
    </Form>
  );
}