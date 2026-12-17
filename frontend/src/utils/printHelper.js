/**
 * Tiện ích in nhiệt K80 (80mm) chuyên dụng cho Sapo F&B POS.
 * Sử dụng cơ chế iframe cách ly (isolated print iframe) để:
 * 1. Không bị ảnh hưởng bởi layout SPA (100vh, overflow: hidden, modal overlay).
 * 2. Luôn in đúng nội dung K80, chuẩn khổ giấy 80mm, tuyệt đối không bị trang trắng.
 * 3. Hỗ trợ đầy đủ phiếu thanh toán, phiếu tạm tính, phiếu báo bếp và biên bản kết ca.
 */

export function printThermalContent(htmlContent, title = 'In phiếu') {
    let iframe = document.getElementById('sapo-thermal-print-frame');
    if (!iframe) {
        iframe = document.createElement('iframe');
        iframe.id = 'sapo-thermal-print-frame';
        iframe.style.position = 'fixed';
        iframe.style.right = '-9999px';
        iframe.style.bottom = '-9999px';
        iframe.style.width = '80mm';
        iframe.style.height = '150mm';
        iframe.style.border = '0';
        iframe.style.opacity = '0';
        iframe.style.pointerEvents = 'none';
        iframe.style.zIndex = '-9999';
        document.body.appendChild(iframe);
    }

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <title>${title}</title>
            <style>
                @page {
                    size: 80mm auto;
                    margin: 2mm 3mm;
                }
                * {
                    box-sizing: border-box;
                    margin: 0;
                    padding: 0;
                }
                body {
                    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
                    font-size: 13px;
                    line-height: 1.35;
                    color: #000;
                    background: #fff;
                    width: 74mm;
                    margin: 0 auto;
                    padding: 4px 2px;
                }
                .no-print {
                    display: none !important;
                }
                .print-only {
                    display: block !important;
                }
                table {
                    width: 100%;
                    border-collapse: collapse;
                }
                th, td {
                    padding: 3px 0;
                    font-size: 12.5px;
                }
                .text-center { text-align: center; }
                .text-right { text-align: right; }
                .text-left { text-align: left; }
                .border-dashed {
                    border-top: 1px dashed #000;
                    border-bottom: 1px dashed #000;
                }
                .border-top-dashed { border-top: 1px dashed #000; }
                .border-top-solid { border-top: 1px solid #000; }
                .border-bottom-dashed { border-bottom: 1px dashed #000; }
                .bold { font-weight: 700; }
                .bolder { font-weight: 900; }
                .sapo-table { width: 100%; border-collapse: collapse; }
                .sapo-table th, .sapo-table td { padding: 4px 0; }
                .sapo-receipt-info-item { display: flex; justify-content: space-between; margin-bottom: 3px; }
                .sapo-receipt-details { display: flex; flex-direction: column; gap: 6px; }
                .sapo-badge {
                    display: inline-block;
                    padding: 1px 4px;
                    border: 1px solid #000;
                    font-size: 11px;
                    font-weight: 700;
                    border-radius: 3px;
                }
                .sapo-kitchen-ticket, .sapo-thermal-receipt {
                    width: 100%;
                }
            </style>
        </head>
        <body>
            ${htmlContent}
        </body>
        </html>
    `);
    doc.close();

    const triggerPrint = () => {
        try {
            iframe.contentWindow.focus();
            iframe.contentWindow.print();
        } catch (e) {
            console.error('Lỗi khi in iframe:', e);
            window.print();
        }
    };

    // Chờ iframe hoàn tất nạp DOM trước khi gọi print
    if (iframe.contentDocument && iframe.contentDocument.readyState === 'complete') {
        setTimeout(triggerPrint, 150);
    } else {
        setTimeout(triggerPrint, 300);
    }
}

export function printReceiptElement(element, title = 'In phiếu') {
    if (!element) {
        window.print();
        return;
    }
    const clone = element.cloneNode(true);
    
    // Loại bỏ các nút chức năng đóng/in
    const noPrintNodes = clone.querySelectorAll('.no-print');
    noPrintNodes.forEach(n => n.remove());

    // Hiển thị các khối chỉ dành cho in
    const printOnlyNodes = clone.querySelectorAll('.print-only');
    printOnlyNodes.forEach(n => {
        n.style.display = 'block';
    });

    printThermalContent(clone.innerHTML, title);
}
