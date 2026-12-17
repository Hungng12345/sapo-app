SELECT item_type, count(*) FROM menu_items GROUP BY item_type
UNION ALL
SELECT 'TOTAL', count(*) FROM menu_items;

-- Check duplicates
SELECT LOWER(TRIM(name)) AS normalized_name, COUNT(*) 
FROM menu_items 
GROUP BY LOWER(TRIM(name)) 
HAVING COUNT(*) > 1;

-- Check missing or empty image_url
SELECT id, name, item_type 
FROM menu_items 
WHERE image_url IS NULL OR length(trim(image_url)) = 0;
