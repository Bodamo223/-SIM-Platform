import { useState } from "react";
import styles from "../css/MaterialViewerPage.module.css";
import {
  SECTION_ORDER,
  SECTION_TITLES,
  SECTION_RENDERERS,
} from "./contentRenderers";
// غيّر اسم الملف هنا لتجرب باقي الـ mocks (01 .. 06)
import mock from "../mocks/03-theory-operating-systems.json";
import { PdfViewer } from "./PdfViewer"; // أو "../components/PdfViewer" حسب مكان الملف

const { lecture = {}, explanation = {} } = mock?.data ?? {};
const sections = explanation?.sections ?? {};

/* ---------- Page ---------- */

export function MaterialViewerPage() {
  const [activeTab, setActiveTab] = useState("explanation");

  return (
    <div className={styles["page"]}>
      <div className={`${styles["page-container"]} dark-theme`}>
        <div className={styles["mobile-tabs"]}>
          <button
            className={`${styles["tab-btn"]} ${activeTab === "explanation" ? styles["tab-active"] : ""}`}
            onClick={() => setActiveTab("explanation")}
          >
            شرح المحاضرة
          </button>
          <button
            className={`${styles["tab-btn"]} ${activeTab === "pdf" ? styles["tab-active"] : ""}`}
            onClick={() => setActiveTab("pdf")}
          >
            ملف PDF
          </button>
        </div>

        <main className={styles["workspace"]}>
          <div
            className={`${styles["explanation-col"]} ${activeTab === "explanation" ? styles["show-mobile"] : styles["hide-mobile"]}`}
          >
            <div className={styles["doc-content"]}>
              <div className={styles["meta-banner"]}>
                <div className={styles["meta-top"]}>
                  <div className={styles["meta-breadcrumbs"]}>
                    <span>{lecture?.course?.name}</span>

                    {lecture?.lecture_number != null && (
                      <>
                        <span className={styles["meta-sep"]}>/</span>

                        <strong className={styles["meta-current"]}>
                          المحاضرة{" "}
                          {String(lecture.lecture_number).padStart(2, "0")}
                        </strong>
                      </>
                    )}
                  </div>
                </div>
                <h1 className={styles["main-title"]}>{lecture?.title}</h1>
                <div className={styles["ai-disclaimer"]}>
                  <i
                    className={`fa-solid fa-wand-magic-sparkles ${styles["disclaimer-icon"]}`}
                  ></i>
                  <div>
                    <strong className={styles["disclaimer-title"]}>
                      تنويه مهم:
                    </strong>{" "}
                    <span className={styles["disclaimer-text"]}>
                      هذا الشرح والتلخيص تم إنشاؤه بواسطة الذكاء الاصطناعي
                      للمساعدة في الدراسة والمراجعة، ويُرجى عدم الاعتماد عليه
                      كبند رئيسي أو بديل عن شرح المحاضر ومراجع الكلية الرسمية.
                    </span>
                  </div>
                </div>
              </div>

              {SECTION_ORDER.map((key) => {
                const renderer = SECTION_RENDERERS[key];
                const data = sections[key];
                if (!renderer || !renderer.hasContent(data)) return null;

                const { Component } = renderer;
                return (
                  <section key={key} className={styles["doc-section"]}>
                    <h2 className={styles["section-heading"]}>
                      {SECTION_TITLES[key]}
                    </h2>
                    <Component data={data} />
                  </section>
                );
              })}
            </div>
          </div>
          <div
            className={`${styles["pdf-col"]} ${activeTab === "pdf" ? styles["show-mobile"] : styles["hide-mobile"]}`}
          >
            <PdfViewer pdfUrl="/SQL-1-(DDL).pdf" />
          </div>
        </main>
      </div>
    </div>
  );
}
