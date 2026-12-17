package com.sapo.sapofbapp.repository;

import com.sapo.sapofbapp.entity.MenuItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface MenuItemRepository extends JpaRepository<MenuItem, Long> {

    List<MenuItem> findByCategoryOrderByIdAsc(String category);

    @Query(value = "SELECT mi.id, mi.name, mi.category, COALESCE(SUM(od.quantity), 0) as sold, mi.price, mi.is_featured, mi.discount " +
            "FROM menu_items mi " +
            "LEFT JOIN order_details od ON mi.id = od.menu_item_id " +
            "GROUP BY mi.id, mi.name, mi.category, mi.price, mi.is_featured, mi.discount " +
            "ORDER BY sold DESC, mi.is_featured DESC, mi.id ASC " +
            "LIMIT 5", nativeQuery = true)
    List<Object[]> getTopSellingItemsRaw();
}
