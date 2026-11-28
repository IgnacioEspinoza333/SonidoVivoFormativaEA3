package sonidoVivo.tienda.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;
import sonidoVivo.tienda.entity.Producto;

// Repositorio de Producto: JpaRepository ya trae guardar, buscar, listar y eliminar
// <Producto, Long> = entidad que maneja y tipo de dato de su id
@Repository
public interface ProductoRepository extends JpaRepository<Producto, Long> {

    // Busca el producto y lo bloquea hasta terminar la transacción.
    // Así, si dos personas compran el último producto a la vez, solo una lo consigue
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Producto p where p.id = :id")
    Optional<Producto> buscarParaActualizar(@Param("id") Long id);
}