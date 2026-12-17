SET client_encoding = 'UTF8';

UPDATE menu_items SET name = 'Trà sữa Ô long', category = 'Trà & Trà sữa', price = 35000, item_type = 'DRINK', image_url = '/images/menu/tra_sua_olong.jpg', is_featured = true, discount = 0 WHERE id = 1;
UPDATE menu_items SET name = 'Trà sữa trân châu', category = 'Trà & Trà sữa', price = 30000, item_type = 'DRINK', image_url = '/images/menu/tra_sua_tran_chau.jpg', is_featured = true, discount = 0 WHERE id = 2;
UPDATE menu_items SET name = 'Cà phê sữa đá', category = 'Cà phê', price = 25000, item_type = 'DRINK', image_url = '/images/menu/ca_phe_sua.jpg', is_featured = true, discount = 0 WHERE id = 5;
UPDATE menu_items SET name = 'Hướng dương rang húng lìu', category = 'Ăn vặt', price = 15000, item_type = 'FOOD', image_url = '/images/menu/huong_duong.jpg', is_featured = false, discount = 0 WHERE id = 7;
UPDATE menu_items SET name = 'Trà dâu tằm tuyết', category = 'Trà hoa quả', price = 35000, item_type = 'DRINK', image_url = '/images/menu/tra_dau_tam.jpg', is_featured = false, discount = 0 WHERE id = 8;
UPDATE menu_items SET name = 'Cà phê cốt dừa', category = 'Cà phê', price = 35000, item_type = 'DRINK', image_url = '/images/menu/ca_phe_cot_dua.jpg', is_featured = false, discount = 0 WHERE id = 9;
UPDATE menu_items SET name = 'Trà tắc mật ong', category = 'Trà hoa quả', price = 15000, item_type = 'DRINK', image_url = '/images/menu/tra_tac_mat_ong.jpg', is_featured = false, discount = 0 WHERE id = 10;

INSERT INTO menu_items (name, category, price, item_type, image_url, is_featured, discount)
SELECT * FROM (VALUES
    ('Cà phê đen đá', 'Cà phê', 20000.0, 'DRINK', '/images/menu/ca_phe_den.jpg', false, 0),
    ('Bạc xỉu ba tầng', 'Cà phê', 28000.0, 'DRINK', '/images/menu/bac_xiu.jpg', false, 0),
    ('Trà sen vàng macchiato', 'Trà & Trà sữa', 40000.0, 'DRINK', '/images/menu/tra_sen_vang.jpg', false, 0),
    ('Trà đào cam sả', 'Trà hoa quả', 35000.0, 'DRINK', '/images/menu/tra_dao_cam_sa.jpg', true, 10),
    ('Sinh tố bơ sáp', 'Nước ép & Sinh tố', 40000.0, 'DRINK', '/images/menu/sinh_to_bo.jpg', false, 0),
    ('Nước cam tươi nguyên chất', 'Nước ép & Sinh tố', 30000.0, 'DRINK', '/images/menu/nuoc_cam_tuoi.jpg', false, 0),
    ('Phở bò tái nạm đặc biệt', 'Mì & Phở', 65000.0, 'FOOD', '/images/menu/pho_bo.jpg', true, 0),
    ('Bún chả Hà Nội truyền thống', 'Món chính', 55000.0, 'FOOD', '/images/menu/bun_cha.jpg', true, 0),
    ('Cơm sườn bì chả nướng', 'Cơm', 50000.0, 'FOOD', '/images/menu/com_suon.jpg', true, 0),
    ('Mì xào bò rau cải', 'Mì & Phở', 45000.0, 'FOOD', '/images/menu/mi_xao_bo.jpg', false, 0),
    ('Bánh mì chảo đặc biệt', 'Món chính', 45000.0, 'FOOD', '/images/menu/banh_mi_chao.jpg', false, 15),
    ('Nem rán giòn truyền thống', 'Khai vị', 40000.0, 'FOOD', '/images/menu/nem_ran.jpg', false, 0),
    ('Gà rán sốt cay chua ngọt', 'Món chính', 55000.0, 'FOOD', '/images/menu/ga_ran.jpg', true, 0),
    ('Khoai tây chiên lắc phô mai', 'Ăn vặt', 30000.0, 'FOOD', '/images/menu/khoai_tay_chien.jpg', false, 0),
    ('Khô gà lá chanh cay giòn', 'Ăn vặt', 35000.0, 'FOOD', '/images/menu/kho_ga_la_chanh.jpg', false, 0),
    ('Bánh tiramisu cacao', 'Bánh ngọt', 35000.0, 'FOOD', '/images/menu/banh_tiramisu.jpg', false, 0),
    ('Bò lúc lắc khoai tây', 'Món chính', 75000.0, 'FOOD', '/images/menu/bo_luc_lac.jpg', false, 0)
) AS v(name, category, price, item_type, image_url, is_featured, discount)
WHERE NOT EXISTS (SELECT 1 FROM menu_items WHERE name = v.name);
