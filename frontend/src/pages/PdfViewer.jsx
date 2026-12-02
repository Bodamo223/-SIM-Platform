import { useState, useRef, useEffect } from "react";
import { Document, Page, pdfjs } from "react-pdf";
// استيراد الستايلات الخاصة بنصوص الـ PDF
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

// نستورد نفس ملف الستايل الخاص بصفحة المحاضرة لنحافظ على شكل السلايدات
import styles from "../css/MaterialViewerPage.module.css";

// خطوة إجبارية: إعداد الـ Worker لكي يعمل react-pdf بشكل صحيح
pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

export function PdfViewer({ pdfUrl = "/SQL-1-(DDL).pdf" }) {
  const [numPages, setNumPages] = useState(null);
  const containerRef = useRef(null);
  const [pageWidth, setPageWidth] = useState(null);
  const [scale, setScale] = useState(1.0);

  // Normalize path if a relative ../../public/ path is passed
  const resolvedPdfUrl =
    typeof pdfUrl === "string" && !pdfUrl.startsWith("http")
      ? pdfUrl.replace(/^(\.\.\/|\.\/)*public\//, "/")
      : pdfUrl;

  // تحديث العرض التفاعلي بناءً على عرض الحاوية (مطروحاً منه 48px للبادينغ)
  useEffect(() => {
    if (!containerRef.current) return;

    const updateWidth = () => {
      if (containerRef.current) {
        const computed = window.getComputedStyle(containerRef.current);
        const padX =
          (parseFloat(computed.paddingLeft) || 0) +
          (parseFloat(computed.paddingRight) || 0);
        const availableWidth = containerRef.current.clientWidth - (padX || 32);
        if (availableWidth > 0) {
          setPageWidth(Math.min(availableWidth, 800));
        }
      }
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(containerRef.current);

    return () => observer.disconnect();
  }, []);

  function onDocumentLoadSuccess({ numPages }) {
    setNumPages(numPages);
  }

  // دوال التحكم في التكبير والتصغير
  const zoomIn = () => {
    setScale((prev) => Math.min(3.0, Math.round((prev + 0.25) * 100) / 100));
  };

  const zoomOut = () => {
    setScale((prev) => Math.max(0.5, Math.round((prev - 0.25) * 100) / 100));
  };

  const resetZoom = () => {
    setScale(1.0);
  };

  const fallbackWidth =
    typeof window !== "undefined" ? Math.min(window.innerWidth - 32, 760) : 600;

  return (
    <>
      <div className={styles["pdf-title-bar"]}>
        <div className={styles["pdf-title-group"]}>
          <i className={`fa-solid fa-file-pdf ${styles["pdf-title-icon"]}`}></i>
          <span className={styles["pdf-title-text"]}>ملف المحاضرة</span>
        </div>
        <div className={styles["pdf-toolbar-group"]}>
          <button
            type="button"
            onClick={zoomIn}
            disabled={scale >= 3.0}
            className={styles["pdf-toolbar-btn"]}
            title="تكبير"
            aria-label="تكبير"
          >
            <i className="fa-solid fa-magnifying-glass-plus"></i>
          </button>

          <button
            type="button"
            onClick={resetZoom}
            className={styles["pdf-scale-badge"]}
            title="إعادة ضبط الحجم (100%)"
            aria-label="إعادة ضبط الحجم إلى 100%"
          >
            {Math.round(scale * 100)}%
          </button>

          <button
            type="button"
            onClick={zoomOut}
            disabled={scale <= 0.5}
            className={styles["pdf-toolbar-btn"]}
            title="تصغير"
            aria-label="تصغير"
          >
            <i className="fa-solid fa-magnifying-glass-minus"></i>
          </button>
        </div>
        <div className={styles["pdf-toolbar-actions"]}>
          <a
            href={resolvedPdfUrl}
            download
            className={`${styles["pdf-toolbar-btn"]} ${styles["pdf-download-btn"]}`}
            title="تحميل ملف الـ PDF"
            aria-label="تحميل ملف الـ PDF"
            target="_blank"
            rel="noopener noreferrer"
          >
            <i className="fa-solid fa-download"></i>
            <span>تحميل</span>
          </a>
        </div>
      </div>
      <div className={styles["pdf-viewer-wrapper"]}>
        {/* شريط الأدوات العلوي الثابت للتحكم في العرض والتكبير والتحميل */}

        {/* الحاوية المسؤولة عن التمرير المستمر للسلايدات */}
        <div ref={containerRef} className={styles["pdf-viewer-scroll"]}>
          <Document
            file={resolvedPdfUrl}
            onLoadSuccess={onDocumentLoadSuccess}
            loading={
              <div className={styles["pdf-loading-state"]}>
                <i className="fa-solid fa-circle-notch fa-spin"></i>
                <span>جاري تحميل ملف المحاضرة...</span>
              </div>
            }
            error={
              <div className={styles["pdf-error-state"]}>
                <i className="fa-solid fa-triangle-exclamation"></i>
                <span>فشل تحميل ملف السلايدات، يرجى التأكد من الرابط.</span>
              </div>
            }
          >
            {numPages &&
              Array.from(new Array(numPages), (el, index) => (
                <div
                  key={`page_${index + 1}`}
                  className={styles["slide-container"]}
                >
                  <div className={styles["slide-content"]}>
                    <Page
                      pageNumber={index + 1}
                      renderTextLayer={false}
                      renderAnnotationLayer={false}
                      width={pageWidth || fallbackWidth}
                      scale={scale}
                    />
                  </div>

                  {/* رقم الشريحة / إجمالي الشرائح */}
                  <div className={styles["slide-overlay"]}>
                    شريحة {index + 1} / {numPages}
                  </div>
                </div>
              ))}
          </Document>
        </div>
      </div>
    </>
  );
}
