package com.sapo.sapofbapp.controller;

import com.sapo.sapofbapp.entity.InventoryItem;
import com.sapo.sapofbapp.service.InventoryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/inventory")
public class InventoryController {

    @Autowired
    private InventoryService inventoryService;

    @GetMapping
    public List<InventoryItem> getAll() {
        return inventoryService.findAll();
    }

    @PostMapping
    public InventoryItem importItem(@RequestBody InventoryItem requestItem) {
        return inventoryService.importItem(requestItem);
    }

    @DeleteMapping("/{id}")
    public void deleteItem(@PathVariable Long id) {
        inventoryService.deleteItem(id);
    }

    @GetMapping("/areas")
    public List<String> getAreasConfig() {
        return inventoryService.getAreasConfig();
    }

    @GetMapping("/table-counts")
    public Map<String, Integer> getTableCountsConfig() {
        return inventoryService.getTableCountsConfig();
    }

    @PostMapping("/setup")
    public void saveRoomAndTableConfig(@RequestBody Map<String, Object> configPayload) {
        inventoryService.saveRoomAndTableConfig(configPayload);
    }
}
