// Botón principal de formularios de autenticación (.btn-auth)
// "disabled" se usa mientras se espera la respuesta del servidor (evita enviar dos veces)
export default function AuthButton({ children, id, disabled = false }) {
  return (
    <button type="submit" className="btn-auth" id={id} disabled={disabled}>
      {children}
    </button>
  );
}