SET client_encoding = 'UTF8';

-- 1. Xóa các món rác / món trùng lặp không có trong lịch sử đơn hàng
DELETE FROM menu_items WHERE id NOT IN (1, 2, 3, 4, 5, 6, 7, 8, 9, 10);

-- 2. Cập nhật 10 món có trong lịch sử đơn hàng (bảo toàn khóa ngoại và lịch sử báo cáo)
UPDATE menu_items SET name = 'Trà sữa Ô long', category = 'Trà & Trà sữa', price = 35000, item_type = 'DRINK', image_url = '/images/menu/tra_sua_olong.jpg', is_featured = true, discount = 0 WHERE id = 1;
UPDATE menu_items SET name = 'Trà sữa trân châu đường đen', category = 'Trà & Trà sữa', price = 30000, item_type = 'DRINK', image_url = '/images/menu/tra_sua_tran_chau.jpg', is_featured = true, discount = 0 WHERE id = 2;
UPDATE menu_items SET name = 'Trà vải lài ngọt ngào', category = 'Trà hoa quả', price = 35000, item_type = 'DRINK', image_url = '/images/menu/tra_vai.jpg', is_featured = false, discount = 0 WHERE id = 3;
UPDATE menu_items SET name = 'Trà dâu tằm truyền thống', category = 'Trà hoa quả', price = 35000, item_type = 'DRINK', image_url = '/images/menu/tra_dau_tam.jpg', is_featured = false, discount = 0 WHERE id = 4;
UPDATE menu_items SET name = 'Cà phê sữa đá', category = 'Cà phê', price = 25000, item_type = 'DRINK', image_url = '/images/menu/ca_phe_sua.jpg', is_featured = true, discount = 0 WHERE id = 5;
UPDATE menu_items SET name = 'Trà dâu tằm lắc tuyết', category = 'Trà hoa quả', price = 35000, item_type = 'DRINK', image_url = '/images/menu/tra_dau_tam.jpg', is_featured = false, discount = 0 WHERE id = 6;
UPDATE menu_items SET name = 'Hướng dương rang húng lìu', category = 'Ăn vặt', price = 15000, item_type = 'FOOD', image_url = '/images/menu/huong_duong.jpg', is_featured = false, discount = 0 WHERE id = 7;
UPDATE menu_items SET name = 'Trà sen vàng macchiato', category = 'Trà & Trà sữa', price = 40000, item_type = 'DRINK', image_url = '/images/menu/tra_sen_vang.jpg', is_featured = true, discount = 0 WHERE id = 8;
UPDATE menu_items SET name = 'Cà phê cốt dừa', category = 'Cà phê', price = 35000, item_type = 'DRINK', image_url = '/images/menu/ca_phe_cot_dua.jpg', is_featured = false, discount = 0 WHERE id = 9;
UPDATE menu_items SET name = 'Trà tắc mật ong nha đam', category = 'Trà hoa quả', price = 15000, item_type = 'DRINK', image_url = '/images/menu/tra_tac_mat_ong.jpg', is_featured = false, discount = 0 WHERE id = 10;

-- 3. Thêm chính xác 41 món ĐỒ UỐNG mới (Đủ 50 Đồ uống)
INSERT INTO menu_items (name, category, price, item_type, image_url, is_featured, discount) VALUES
    ('Cà phê đen đá', 'Cà phê', 20000.0, 'DRINK', '/images/menu/ca_phe_den.jpg', false, 0),
    ('Cà phê đen nóng', 'Cà phê', 20000.0, 'DRINK', '/images/menu/ca_phe_den_nong.jpg', false, 0),
    ('Cà phê sữa nóng', 'Cà phê', 25000.0, 'DRINK', '/images/menu/ca_phe_sua_nong.jpg', false, 0),
    ('Bạc xỉu ba tầng', 'Cà phê', 28000.0, 'DRINK', '/images/menu/bac_xiu.jpg', false, 0),
    ('Cà phê trứng Hà Nội', 'Cà phê', 35000.0, 'DRINK', '/images/menu/ca_phe_trung.jpg', true, 0),
    ('Cà phê muối xứ Huế', 'Cà phê', 32000.0, 'DRINK', '/images/menu/ca_phe_muoi.jpg', true, 0),
    ('Americano đá đậm vị', 'Cà phê máy', 28000.0, 'DRINK', '/images/menu/americano.jpg', false, 0),
    ('Espresso nóng nguyên chất', 'Cà phê máy', 25000.0, 'DRINK', '/images/menu/espresso.jpg', false, 0),
    ('Cappuccino tạo hình bọt sữa', 'Cà phê máy', 38000.0, 'DRINK', '/images/menu/cappuccino.jpg', false, 0),
    ('Latte đá vani', 'Cà phê máy', 38000.0, 'DRINK', '/images/menu/latte.jpg', false, 0),
    ('Mocha đá sốt socola', 'Cà phê máy', 40000.0, 'DRINK', '/images/menu/mocha.jpg', false, 0),
    ('Cold brew cam vàng mật ong', 'Cold Brew', 38000.0, 'DRINK', '/images/menu/cold_brew_cam.jpg', true, 10),
    ('Cold brew truyền thống ủ lạnh', 'Cold Brew', 35000.0, 'DRINK', '/images/menu/cold_brew.jpg', false, 0),
    ('Trà sữa matcha Nhật Bản', 'Trà & Trà sữa', 35000.0, 'DRINK', '/images/menu/matcha_latte.jpg', false, 0),
    ('Trà sữa nướng hoàng kim', 'Trà & Trà sữa', 38000.0, 'DRINK', '/images/menu/tra_sua_nuong.jpg', true, 0),
    ('Trà sữa Thái xanh thạch dừa', 'Trà & Trà sữa', 30000.0, 'DRINK', '/images/menu/tra_thai_xanh.jpg', false, 0),
    ('Trà sữa Thái đỏ truyền thống', 'Trà & Trà sữa', 30000.0, 'DRINK', '/images/menu/tra_thai_do.jpg', false, 0),
    ('Trà sữa lài sữa tươi', 'Trà & Trà sữa', 32000.0, 'DRINK', '/images/menu/tra_sua_lai.jpg', false, 0),
    ('Trà sữa khoai môn dẻo', 'Trà & Trà sữa', 35000.0, 'DRINK', '/images/menu/tra_khoai_mon.jpg', false, 0),
    ('Trà sữa socola hạnh nhân', 'Trà & Trà sữa', 35000.0, 'DRINK', '/images/menu/tra_socola.jpg', false, 0),
    ('Trà olong kem cheese béo ngậy', 'Trà & Trà sữa', 42000.0, 'DRINK', '/images/menu/olong_kem_cheese.jpg', true, 0),
    ('Trà lài kem cheese macchiato', 'Trà & Trà sữa', 40000.0, 'DRINK', '/images/menu/lai_kem_cheese.jpg', false, 0),
    ('Trà đào cam sả', 'Trà hoa quả', 35000.0, 'DRINK', '/images/menu/tra_dao_cam_sa.jpg', true, 10),
    ('Trà xoài nhiệt đới macchiato', 'Trà hoa quả', 40000.0, 'DRINK', '/images/menu/tra_xoai.jpg', false, 0),
    ('Trà ổi hồng hạt chia', 'Trà hoa quả', 35000.0, 'DRINK', '/images/menu/tra_oi_hong.jpg', false, 0),
    ('Trà thanh long đỏ nha đam', 'Trà hoa quả', 35000.0, 'DRINK', '/images/menu/tra_thanh_long.jpg', false, 0),
    ('Trà atiso đỏ hạt sen', 'Trà hoa quả', 32000.0, 'DRINK', '/images/menu/tra_atiso.jpg', false, 0),
    ('Trà chanh hoa cúc mật ong', 'Trà hoa quả', 25000.0, 'DRINK', '/images/menu/tra_chanh.jpg', false, 0),
    ('Trà gừng sả mật ong nóng', 'Trà thảo mộc', 28000.0, 'DRINK', '/images/menu/tra_gung.jpg', false, 0),
    ('Trà hoa đậu biếc hạt chia', 'Trà hoa quả', 30000.0, 'DRINK', '/images/menu/tra_dau_biec.jpg', false, 0),
    ('Nước cam tươi nguyên chất', 'Nước ép & Sinh tố', 30000.0, 'DRINK', '/images/menu/nuoc_cam_tuoi.jpg', false, 0),
    ('Nước ép dưa hấu mát lạnh', 'Nước ép & Sinh tố', 28000.0, 'DRINK', '/images/menu/nuoc_ep_dua_hau.jpg', false, 0),
    ('Nước ép táo xanh cần tây', 'Nước ép & Sinh tố', 35000.0, 'DRINK', '/images/menu/nuoc_ep_tao.jpg', false, 0),
    ('Nước ép dứa mật ong tươi', 'Nước ép & Sinh tố', 30000.0, 'DRINK', '/images/menu/nuoc_ep_dua.jpg', false, 0),
    ('Nước ép cà rốt cam tươi', 'Nước ép & Sinh tố', 32000.0, 'DRINK', '/images/menu/nuoc_ep_ca_rot.jpg', false, 0),
    ('Sinh tố bơ sáp Đắk Lắk', 'Nước ép & Sinh tố', 40000.0, 'DRINK', '/images/menu/sinh_to_bo.jpg', true, 0),
    ('Sinh tố xoài cát chín vàng', 'Nước ép & Sinh tố', 35000.0, 'DRINK', '/images/menu/sinh_to_xoai.jpg', false, 0),
    ('Sinh tố dâu tây sữa chua', 'Nước ép & Sinh tố', 40000.0, 'DRINK', '/images/menu/sinh_to_dau.jpg', false, 0),
    ('Matcha đá xay kem tươi', 'Đá xay', 42000.0, 'DRINK', '/images/menu/matcha_ice.jpg', true, 0),
    ('Chocolate đá xay hạnh nhân', 'Đá xay', 42000.0, 'DRINK', '/images/menu/socola_ice.jpg', false, 0),
    ('Cookie đá xay caramel', 'Đá xay', 42000.0, 'DRINK', '/images/menu/cookie_ice.jpg', false, 0);

-- 4. Thêm chính xác 49 MÓN ĂN mới (Đủ 50 Món ăn)
INSERT INTO menu_items (name, category, price, item_type, image_url, is_featured, discount) VALUES
    ('Cơm sườn bì chả nướng', 'Cơm', 50000.0, 'FOOD', '/images/menu/com_suon.jpg', true, 0),
    ('Cơm gà xối mỡ giòn da', 'Cơm', 55000.0, 'FOOD', '/images/menu/com_ga_xoi_mo.jpg', true, 0),
    ('Cơm chiên dưa bò cải chua', 'Cơm', 50000.0, 'FOOD', '/images/menu/com_chien_dua_bo.jpg', true, 0),
    ('Cơm chiên hải sản trứng muối', 'Cơm', 55000.0, 'FOOD', '/images/menu/com_chien_hai_san.jpg', false, 0),
    ('Cơm bò lúc lắc sốt tiêu', 'Cơm', 65000.0, 'FOOD', '/images/menu/com_bo_luc_lac.jpg', false, 0),
    ('Cơm niêu cá kho tộ miền Tây', 'Cơm', 60000.0, 'FOOD', '/images/menu/com_nieu_ca_kho.jpg', false, 0),
    ('Cơm thịt kho tàu trứng cút', 'Cơm', 45000.0, 'FOOD', '/images/menu/com_thit_kho.jpg', false, 0),
    ('Cơm rang kim chi thịt bò', 'Cơm', 48000.0, 'FOOD', '/images/menu/com_rang_kim_chi.jpg', false, 0),
    ('Cơm sườn non sốt chua ngọt', 'Cơm', 50000.0, 'FOOD', '/images/menu/com_suon_chua_ngot.jpg', false, 0),
    ('Phở bò tái nạm đặc biệt', 'Mì & Phở', 65000.0, 'FOOD', '/images/menu/pho_bo.jpg', true, 0),
    ('Phở gà ta lá chanh đặc biệt', 'Mì & Phở', 55000.0, 'FOOD', '/images/menu/pho_ga.jpg', false, 0),
    ('Bún chả Hà Nội truyền thống', 'Món chính', 55000.0, 'FOOD', '/images/menu/bun_cha.jpg', true, 0),
    ('Bún bò Huế giò heo chả cua', 'Món chính', 60000.0, 'FOOD', '/images/menu/bun_bo_hue.jpg', true, 0),
    ('Bún riêu cua đồng tóp mỡ', 'Món chính', 45000.0, 'FOOD', '/images/menu/bun_rieu.jpg', false, 0),
    ('Bún thang Phố Cổ Hà Nội', 'Món chính', 55000.0, 'FOOD', '/images/menu/bun_thang.jpg', false, 0),
    ('Hủ tiếu Nam Vang sườn tôm', 'Món chính', 55000.0, 'FOOD', '/images/menu/hu_tieu.jpg', false, 0),
    ('Bún thịt nướng chả giò giòn', 'Món chính', 50000.0, 'FOOD', '/images/menu/bun_thit_nuong.jpg', false, 0),
    ('Mì xào bò rau cải', 'Mì & Phở', 45000.0, 'FOOD', '/images/menu/mi_xao_bo.jpg', false, 0),
    ('Mì xào hải sản sốt XO', 'Mì & Phở', 55000.0, 'FOOD', '/images/menu/mi_xao_hai_san.jpg', false, 0),
    ('Miến xào cua bể tay cầm', 'Mì & Phở', 65000.0, 'FOOD', '/images/menu/mien_xao_cua.jpg', true, 0),
    ('Bò lúc lắc khoai tây', 'Món chính', 75000.0, 'FOOD', '/images/menu/bo_luc_lac.jpg', false, 0),
    ('Bò né hoa quả sốt tiêu đen', 'Món chính', 70000.0, 'FOOD', '/images/menu/bo_ne.jpg', false, 0),
    ('Bò bít tết thăn ngoại sốt tiêu', 'Món chính', 120000.0, 'FOOD', '/images/menu/bo_bit_tet.jpg', true, 0),
    ('Sườn heo nướng mật ong BBQ', 'Đồ nướng', 85000.0, 'FOOD', '/images/menu/suon_nuong.jpg', true, 0),
    ('Ba chỉ heo nướng kim chi cay', 'Đồ nướng', 75000.0, 'FOOD', '/images/menu/ba_chi_nuong.jpg', false, 0),
    ('Dẻ sườn bò nướng than hoa', 'Đồ nướng', 110000.0, 'FOOD', '/images/menu/de_suon_nuong.jpg', false, 0),
    ('Gà nướng sốt tiêu rừng nửa con', 'Món chính', 115000.0, 'FOOD', '/images/menu/ga_nuong.jpg', false, 0),
    ('Gà hấp lá chanh nửa con', 'Món chính', 110000.0, 'FOOD', '/images/menu/ga_hap.jpg', false, 0),
    ('Mực một nắng nướng sa tế', 'Hải sản', 95000.0, 'FOOD', '/images/menu/muc_nuong_sa_te.jpg', true, 0),
    ('Mực chiên giòn sốt me chua ngọt', 'Hải sản', 85000.0, 'FOOD', '/images/menu/muc_chien_gion.jpg', false, 0),
    ('Tôm sú nướng muối ớt cay nồng', 'Hải sản', 90000.0, 'FOOD', '/images/menu/tom_nuong_muoi_ot.jpg', false, 0),
    ('Tôm hấp nước dừa tươi', 'Hải sản', 85000.0, 'FOOD', '/images/menu/tom_hap_nuoc_dua.jpg', false, 0),
    ('Lẩu riêu cua bắp bò sườn sụn', 'Lẩu', 250000.0, 'FOOD', '/images/menu/lau_rieu_cua.jpg', true, 0),
    ('Lẩu gà lá é đặc sản Phú Yên', 'Lẩu', 220000.0, 'FOOD', '/images/menu/lau_ga_la_e.jpg', true, 0),
    ('Lẩu hải sản chua cay Tomyum', 'Lẩu', 280000.0, 'FOOD', '/images/menu/lau_hai_san.jpg', false, 0),
    ('Canh chua cá lóc miền Tây', 'Món chính', 65000.0, 'FOOD', '/images/menu/canh_chua_ca_loc.jpg', false, 0),
    ('Canh gà lá giang chua thanh', 'Món chính', 65000.0, 'FOOD', '/images/menu/canh_ga_la_giang.jpg', false, 0),
    ('Nem rán giòn truyền thống', 'Khai vị', 40000.0, 'FOOD', '/images/menu/nem_ran.jpg', false, 0),
    ('Nem chua rán giòn Phố Cổ', 'Ăn vặt', 40000.0, 'FOOD', '/images/menu/nem_chua_ran.jpg', false, 0),
    ('Phở cuốn thịt bò tươi chấm mắm', 'Khai vị', 45000.0, 'FOOD', '/images/menu/pho_cuon.jpg', true, 0),
    ('Gỏi cuốn tôm thịt chấm tương bơ', 'Khai vị', 35000.0, 'FOOD', '/images/menu/goi_cuon.jpg', false, 0),
    ('Gỏi ngó sen tôm thịt tai heo', 'Khai vị', 65000.0, 'FOOD', '/images/menu/goi_ngo_sen.jpg', false, 0),
    ('Salad ức gà sốt mè rang', 'Khai vị', 45000.0, 'FOOD', '/images/menu/salad_uc_ga.jpg', false, 0),
    ('Bánh mì chảo đặc biệt', 'Món chính', 45000.0, 'FOOD', '/images/menu/banh_mi_chao.jpg', false, 15),
    ('Gà rán sốt cay chua ngọt', 'Món chính', 55000.0, 'FOOD', '/images/menu/ga_ran.jpg', true, 0),
    ('Cánh gà chiên nước mắm tỏi ớt', 'Ăn vặt', 60000.0, 'FOOD', '/images/menu/canh_ga_chien_mam.jpg', true, 0),
    ('Khoai tây chiên lắc phô mai', 'Ăn vặt', 30000.0, 'FOOD', '/images/menu/khoai_tay_chien.jpg', false, 0),
    ('Bánh tiramisu cacao', 'Bánh ngọt', 35000.0, 'FOOD', '/images/menu/banh_tiramisu.jpg', false, 0),
    ('Bánh cheesecake dâu tây', 'Bánh ngọt', 38000.0, 'FOOD', '/images/menu/cheesecake.jpg', false, 0);
