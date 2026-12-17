package com.sapo.sapofbapp.controller;

import com.sapo.sapofbapp.entity.MenuItem;
import com.sapo.sapofbapp.service.MenuService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/menu")
public class MenuController {

    @Autowired
    private MenuService menuService;

    @GetMapping
    public List<MenuItem> getAll() {
        return menuService.findAll();
    }

    @PostMapping
    public MenuItem saveOrUpdate(@RequestBody MenuItem item) {
        return menuService.save(item);
    }

    @DeleteMapping("/{id}")
    public void deleteItem(@PathVariable Long id) {
        menuService.deleteItem(id);
    }
}
