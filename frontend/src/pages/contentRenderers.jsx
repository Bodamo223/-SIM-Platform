/* eslint-disable react-refresh/only-export-components */
import { useState } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import styles from "../css/MaterialViewerPage.module.css";

/* ---------- Constants ---------- */

export const SECTION_ORDER = [
  "introduction",
  "main_explanation",
  "examples_questions",
  "rules_key_points",
  "common_mistakes",
  "final_summary",
];

export const SECTION_TITLES = {
  introduction: "القسم الأول: مقدمة وأهداف المحاضرة",
  main_explanation: "القسم الثاني: الشرح الأساسي",
  examples_questions: "القسم الثالث: أمثلة وأسئلة مهمة",
  rules_key_points: "القسم الرابع: القواعد والقوانين والنقاط المهمة",
  common_mistakes: "القسم الخامس: الأخطاء الشائعة وكيفية تجنبها",
  final_summary: "القسم السادس: الملخص والمراجعة النهائية",
};

const TONE_CLASS = { info: "badge-blue", danger: "badge-red" };
const ARABIC_RE = /[\u0600-\u06FF]/;

/* ---------- Math (KaTeX) ---------- */

function MathText({ latex, display = false }) {
  const html = katex.renderToString(String(latex), {
    displayMode: display,
    throwOnError: false,
  });
  return (
    <span
      dir="ltr"
      className={styles["math-inline"]}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/* ---------- Inline text: **bold** , `code` , $math$ ---------- */

export function renderInline(text = "") {
  return String(text)
    .split(/(\*\*[^*]+\*\*|`[^`]+`|\$[^$]+\$)/g)
    .map((part, i) => {
      if (part.length > 4 && part.startsWith("**") && part.endsWith("**")) {
        return <strong key={i}>{part.slice(2, -2)}</strong>;
      }
      if (part.length > 2 && part.startsWith("`") && part.endsWith("`")) {
        return (
          <span key={i} className={styles["inline-math"]}>
            {part.slice(1, -1)}
          </span>
        );
      }
      if (part.length > 2 && part.startsWith("$") && part.endsWith("$")) {
        return <MathText key={i} latex={part.slice(1, -1)} />;
      }
      return part;
    });
}

/* ---------- Blocks ---------- */

function TableCell({ cell }) {
  if (typeof cell === "string") return <td>{renderInline(cell)}</td>;
  return (
    <td>
      <span className={styles[TONE_CLASS[cell?.tone]]}>{cell?.text}</span>
    </td>
  );
}

function CodeBlock({ block }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(block.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // النسخ مش متاح (مثلًا بدون https): نتجاهل بهدوء
    }
  };

  return (
    <div className={styles["code-block"]}>
      <div className={styles["code-header"]}>
        <span className={styles["code-meta"]}>
          {block.caption ? `${block.caption} • ` : ""}
          {block.language}
        </span>
        <button className={styles["copy-btn"]} onClick={handleCopy}>
          <i className="fa-regular fa-copy"></i> {copied ? "تم النسخ" : "نسخ"}
        </button>
      </div>
      <pre className={styles["code-pre"]}>
        <code>{block.code}</code>
      </pre>
    </div>
  );
}

function Block({ block }) {
  switch (block.type) {
    case "paragraph":
      return block.text ? (
        <p className={styles["paragraph"]}>{renderInline(block.text)}</p>
      ) : null;

    case "definition":
      return (
        <div className={styles["definition-card"]}>
          <div className={styles["def-title"]}>
            <i className="fa-solid fa-quote-right"></i> تعريف أكاديمي:{" "}
            {block.term}
          </div>
          <p className={styles["def-text"]}>{renderInline(block.text)}</p>
          {block.slide && (
            <div className={styles["def-reference"]}>
              شريحة {block.slide} <i className="fa-solid fa-arrow-left"></i>
            </div>
          )}
        </div>
      );

    case "list": {
      if (!block.items?.length) return null;
      if (block.style === "checklist") {
        return (
          <ul className={styles["check-list"]}>
            {block.items.map((item, i) => (
              <li key={i}>
                <i className="fa-solid fa-check"></i>
                <span>{renderInline(item)}</span>
              </li>
            ))}
          </ul>
        );
      }
      const Tag = block.style === "ordered" ? "ol" : "ul";
      return (
        <Tag className={styles["content-list"]}>
          {block.items.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </Tag>
      );
    }

    case "table": {
      if (!block.columns?.length || !block.rows?.length) return null;
      const isRtl = ARABIC_RE.test(block.columns.join(""));
      return (
        <div className={styles["table-container"]}>
          <table
            className={`${styles["figma-table"]} ${isRtl ? styles["table-rtl"] : ""}`}
          >
            <thead>
              <tr>
                {block.columns.map((col, i) => (
                  <th key={i}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <TableCell key={j} cell={cell} />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    case "code":
      return block.code ? <CodeBlock block={block} /> : null;

    case "equation":
      return block.latex ? (
        <div className={styles["equation"]}>
          <MathText latex={block.latex} display={block.display !== false} />
          {block.explanation && (
            <p className={styles["equation-note"]}>
              {renderInline(block.explanation)}
            </p>
          )}
        </div>
      ) : null;

    case "callout":
      return (
        <div
          className={`${styles["notice-box"]} ${styles[`notice-${block.variant}`] ?? ""}`}
        >
          <strong>
            <i className="fa-solid fa-circle-exclamation"></i> {block.title}:
          </strong>{" "}
          {renderInline(block.text)}
        </div>
      );

    default:
      // نوع غير معروف: يتجاهل بأمان
      return null;
  }
}

/* ---------- Section 1: Introduction ---------- */

function Introduction({ data }) {
  return (
    <>
      {data.intro && (
        <p className={styles["paragraph"]}>{renderInline(data.intro)}</p>
      )}
      {data.objectives?.length > 0 && (
        <>
          <h3 className={styles["sub-heading"]}>أهداف التعلم للمحاضرة:</h3>
          <div className={styles["objectives-grid"]}>
            {data.objectives.map((goal, i) => (
              <div key={i} className={styles["objective-card"]}>
                <i className="fa-solid fa-check"></i>
                <p>{renderInline(goal)}</p>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}

/* ---------- Section 2: Main explanation ---------- */

function MainExplanation({ data }) {
  return data.topics.map((topic, i) => (
    <div key={i}>
      <h3 className={styles["sub-heading"]}>{topic.title}</h3>
      {topic.blocks?.map((block, j) => (
        <Block key={j} block={block} />
      ))}
    </div>
  ));
}

/* ---------- Section 3: Examples & questions ---------- */

const getExamples = (d) =>
  (d?.items ?? []).filter(
    (item) =>
      (item.kind === "example" && item.problem) ||
      (item.kind === "question" && item.question),
  );

function ExampleCard({ item }) {
  return (
    <div className={styles["example-card"]}>
      <span className={styles["card-tag"]}>مثال</span>
      {item.title && <h4 className={styles["card-title"]}>{item.title}</h4>}
      <p className={styles["paragraph"]}>{renderInline(item.problem)}</p>
      {item.steps?.length > 0 && (
        <ol className={styles["steps-list"]}>
          {item.steps.map((step, i) => (
            <li key={i}>{renderInline(step)}</li>
          ))}
        </ol>
      )}
      {item.answer && (
        <div className={styles["answer-box"]}>
          {renderInline(item.answer)} <strong>الناتج:</strong>
        </div>
      )}
      {item.explanation && (
        <p className={styles["card-note"]}>{renderInline(item.explanation)}</p>
      )}
    </div>
  );
}

function QuestionCard({ item }) {
  return (
    <div className={styles["question-card"]}>
      <span className={styles["card-tag"]}>سؤال</span>
      <h4 className={styles["card-title"]}>{renderInline(item.question)}</h4>
      {item.answer && (
        <div className={styles["answer-box"]}>
          <strong>الإجابة:</strong> {renderInline(item.answer)}
        </div>
      )}
      {item.explanation && (
        <p className={styles["card-note"]}>{renderInline(item.explanation)}</p>
      )}
    </div>
  );
}

function ExamplesQuestions({ data }) {
  return getExamples(data).map((item, i) =>
    item.kind === "example" ? (
      <ExampleCard key={i} item={item} />
    ) : (
      <QuestionCard key={i} item={item} />
    ),
  );
}

/* ---------- Section 4: Rules & key points ---------- */

const getRules = (d) =>
  (d?.items ?? []).filter((item) => item.kind === "rule" && item.text);

function RulesKeyPoints({ data }) {
  return getRules(data).map((rule, i) => (
    <div key={i} className={styles["rule-card"]}>
      {rule.title && <h4 className={styles["card-title"]}>{rule.title}</h4>}
      <p className={styles["paragraph"]}>{renderInline(rule.text)}</p>
      {rule.equation && (
        <div className={styles["equation"]}>
          <MathText latex={rule.equation} display />
        </div>
      )}
      {rule.conditions?.length > 0 && (
        <div className={styles["rule-conditions"]}>
          <span className={styles["rule-conditions-label"]}>الشروط:</span>
          <ul className={styles["content-list"]}>
            {rule.conditions.map((c, j) => (
              <li key={j}>{renderInline(c)}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  ));
}

/* ---------- Section 5: Common mistakes ---------- */

const getMistakes = (d) =>
  (d?.items ?? []).filter((item) => item.mistake || item.correction);

function MistakeRow({ label, tone, text }) {
  if (!text) return null;
  return (
    <div className={styles["mistake-row"]}>
      <span className={`${styles["mistake-label"]} ${styles[tone] ?? ""}`}>
        {label}
      </span>
      <span>{renderInline(text)}</span>
    </div>
  );
}

function CommonMistakes({ data }) {
  return getMistakes(data).map((item, i) => (
    <div key={i} className={styles["mistake-card"]}>
      {item.title && (
        <h4 className={styles["card-title"]}>
          <i className="fa-solid fa-triangle-exclamation"></i> {item.title}
        </h4>
      )}
      <MistakeRow label="الخطأ" tone="mistake-bad" text={item.mistake} />
      <MistakeRow label="السبب" tone="" text={item.why} />
      <MistakeRow label="التصحيح" tone="mistake-good" text={item.correction} />
    </div>
  ));
}

/* ---------- Section 6: Final summary ---------- */

function FinalSummary({ data }) {
  return (
    <div className={styles["summary-card"]}>
      <ul className={styles["check-list"]}>
        {data.points.map((point, i) => (
          <li key={i}>
            <i className="fa-solid fa-check"></i>
            <span>{renderInline(point)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- Registry: component + "has content" check per section ---------- */

export const SECTION_RENDERERS = {
  introduction: {
    Component: Introduction,
    hasContent: (d) => Boolean(d?.intro) || d?.objectives?.length > 0,
  },
  main_explanation: {
    Component: MainExplanation,
    hasContent: (d) => d?.topics?.length > 0,
  },
  examples_questions: {
    Component: ExamplesQuestions,
    hasContent: (d) => getExamples(d).length > 0,
  },
  rules_key_points: {
    Component: RulesKeyPoints,
    hasContent: (d) => getRules(d).length > 0,
  },
  common_mistakes: {
    Component: CommonMistakes,
    hasContent: (d) => getMistakes(d).length > 0,
  },
  final_summary: {
    Component: FinalSummary,
    hasContent: (d) => d?.points?.length > 0,
  },
};
