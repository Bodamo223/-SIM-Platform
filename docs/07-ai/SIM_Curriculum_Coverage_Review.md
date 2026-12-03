# منصة SIM — مراجعة تغطية المنهج الدراسي (Curriculum Coverage Review)
المراجعة 0.2 (Revision 0.2) | المصدر: `SIM 132 Study Plan.pdf`، الصفحتان 1–2

تُدرج الخطة الدراسية 132 ساعة معتمدة موزعة على ثمانية فصول دراسية (17 ساعة لكل فصل من الفصول 1–6، و15 ساعة لكل من الفصلين 7–8). وهذه خطة دراسية استرشادية، وليست تغييرًا في قاعدة التحقق المعتمدة بالمنصة لنطاق 13–21 ساعة معتمدة في الجدول الدراسي. وتغيب عن الخطة أسماء المقررات الاختيارية وتوصيفات المقررات التفصيلية (Syllabi). ويمثّل الربط التالي استنتاجًا هندسيًا من عناوين المقررات، وليس ادعاءً بمحتوى المحاضرات الفعلي.

| الفصل الدراسي | المقررات المسماة (بترتيب المصدر) | تغطية المحتوى المرشحة |
|---|---|---|
| 1 | رياضيات 1 (`Math I`)؛ فيزياء 1 (`Physics I`)؛ مقدمة في تكنولوجيا الحوسبة (`Introduction to Computing Technology`)؛ برمجة الحاسب (`Computer Programming`)؛ اللغة الإنجليزية (`English`)؛ حقوق الإنسان (`Human Rights`) | `math`, `function_plot`, `coordinate_diagram`, `code`, `flowchart`, `definitions`, original-language examples, `question_answer` |
| 2 | رياضيات 2 (`Math II`)؛ مقدمة في الاحتمالات (`Introduction to Probability`)؛ فيزياء 2 (`Physics II`)؛ رياضيات علوم الحاسب (`Mathematics for Computer Science`)؛ البرمجة كائنية التوجه (`Object Oriented Programming`)؛ اللغة العربية (`Arabic`) | `math`, `worked_example`, `chart`, `truth_table`, `graph`, `code`, `sequence_diagram`, text |
| 3 | رياضيات 3 (`Math III`)؛ الأدوات الحسابية لعلوم البيانات (`Computational Tools for Data Science`)؛ هياكل البيانات (`Data Structures`)؛ نظرية هندسة البرمجيات (`Software Engineering Theory`)؛ نظم الوسائط المتعددة (`Multimedia Systems`)؛ برمجة الألعاب (`Game Programming`) | `matrix`, `chart`, `algorithm`, `tree`, `graph`, `step_visualization`, `sequence_diagram`, `state_machine`, `image_reference`, `code` |
| 4 | رياضيات 4 (`Math IV`)؛ برمجة الويب (`Web Programming`)؛ قواعد البيانات (`Database`)؛ التفاعل بين الإنسان والحاسب (`Human Computer Interaction`)؛ تحليل متطلبات البرمجيات (`Software Requirements Analysis`) | `math`, `code`, `entity_relationship`, `table`, `image_reference`, `sequence_diagram`, `state_machine`, `flowchart` |
| 5 | الجبر الخطي (`Linear Algebra`)؛ نظم التشغيل (`Operating Systems`)؛ تصميم وتحليل الخوارزميات (`Design and Analysis of Algorithms`)؛ الطرق المتقدمة للوسائط المتعددة (`Advanced Methods for Multimedia`) | `matrix`, `coordinate_diagram`, `timeline`, `state_machine`, `algorithm`, `chart`, `step_visualization`, `image_reference` |
| 6 | الحسابات العددية (`Numerical Computation`)؛ الذكاء الاصطناعي للألعاب (`AI for Game`)؛ تطوير تطبيقات الهاتف المحمول (`Mobile Application Development`) | `matrix`, `function_plot`, `worked_example`, `step_visualization`, `graph`, `state_machine`, `code`, `image_reference` |
| 7 | رسوميات الحاسب (`Computer Graphics`)؛ مشروع 1 (`Project I`) | `coordinate_diagram`, `matrix`, `math`, `image_reference`, `flowchart`, `sequence_diagram`, `timeline` |
| 8 | تصميم ونمذجة الألعاب (`Game Design & Modeling`)؛ مشروع 2 (`Project II`) | `state_machine`, `coordinate_diagram`, `graph`, `image_reference`, `timeline`, `sequence_diagram` |
| مشروط (Conditional) | رياضيات 0 (`Math 0`) | `math`, `worked_example`, `function_plot` |

تخصص الخطة 32 ساعة معتمدة لمقررات SIM الاختيارية، و6 ساعات للمقررات الاختيارية الجامعية، و4 ساعات للمقررات الاختيارية الحرة. ويُعد مقرر `Math 0` إلزاميًا لبعض الطلاب ويُحتسب بمقدار ساعتين معتمدتين ضمن المقررات الاختيارية الحرة. وتبقى قوائم المقررات الاختيارية وتوصيفاتها معلقة. ولم تُنشأ أي سجلات مقررات جديدة أو متطلبات سابقة.

## ثمانية أنواع كتل إضافية (Eight additional block types)
- `matrix`: مدخلات مستطيلة بأبعاد محدودة؛ وتكون المدخلات سلاسل نصية خاملة (Inert Strings).
- `function_plot`: نقاط رقمية محدودة مأخوذة كعينات؛ دون تقييم للتعبيرات الرياضية؛ مع الحفاظ على نقاط عدم الاتصال عبر كتل منفصلة أو مراجع للمصدر، ويُمنع الاستيفاء (Interpolate) عبر الفجوات.
- `truth_table`: عروض صفوف متسقة وقيم منطقية فقط؛ مع التحقق من الترويسات واتساق الصفوف.
- `state_machine`: حالات فريدة، وحالة ابتدائية صالحة، ونقاط طرفية صالحة للانتقالات.
- `sequence_diagram`: مشاركون فريدون ورسائل مرتبة ذات نقاط طرفية صالحة.
- `entity_relationship`: كيانات فريدة، ونقاط طرفية صالحة، وتعدديات (Cardinalities) صريحة؛ وتكون السمات وأدوار المفاتيح بيانات وصفية للعرض وليست لتنفيذ SQL.
- `coordinate_diagram`: إحداثيات ثنائية الأبعاد محدودة ونقاط طرفية صالحة للقطع المستقيمة؛ دون استخدام SVG عشوائي.
- `step_visualization`: لقطات خاملة مرتبة ذات تمييزات صالحة تبدأ من الصفر (Zero-Based)؛ دون محاكاة قابلة للتنفيذ يولّدها النموذج.

تحتفظ جميع الكتل بحقلي `origin` و`source_pages`. وينبغي استخدام مراجع ملف PDF الأصلي المصرح به مع أوصاف نصية للرسوميات ثلاثية الأبعاد الفعلية (3D Graphics)، ومخططات UML المعقدة، وصور معالجة الإشارات، ونماذج واجهات المستخدم (UI Mockups)، وغيرها من الأشكال التي لا يمكن تمثيلها بأمانة. يُمنع اختلاق رسوم بيانية أو قيم أو نتائج. وتبقى الأنواع العشرون القائمة مدعومة. ويُعد النطاق الحالي مرشحًا من 28 نوعًا وليس إثباتًا للتغطية الكاملة لجميع المقررات. ولا يزال تنفيذ العارض (Renderer) والمدقق الدلالي (Semantic Validator) مطلوبًا.

## التسليم لمرحلة الاختبار (Testing handoff)
العينات الذهبية المرشحة: `Computer Programming`، و`Data Structures`، و`Design and Analysis of Algorithms`، و`Linear Algebra`، و`Numerical Computation`، و`Introduction to Probability`، و`Physics II`، و`Database`، و`Software Requirements Analysis`، و`Operating Systems`، و`Computer Graphics`، و`Multimedia Systems`، و`Game Programming` أو `AI for Game`، و`Arabic` أو `English`، ومحاضرة ممسوحة ضوئيًا (Scanned Lecture). يجب اختيار ملفات PDF فعلية مصرح بها وتضمين جميع أنواع الكتل الـ 28 عبر ملفات الاختبار الثابتة (Fixtures). لا تُرسل أي طلبات للنموذج الآن. تُنفّذ اختبارات الخلفية المُحاكاة (Mocked) أثناء التنفيذ؛ وتُجرى اختبارات التكامل الحقيقي مع المزود والتقييم وفق المعيار البشري بعد تنفيذ الخلفية وقبل التفعيل الإنتاجي. وتلي اختبارات إمكانية الوصول والعرض للواجهة الأمامية مرحلة تكامل الواجهة الأمامية. وتُعاد مراجعة تغطية المقررات الاختيارية عند توفر أسمائها أو موادها.

## مواءمة تخطيط التنفيذ — 2026-12-02 (Implementation planning alignment — 2026-12-02)

يبقى القرار `D18` مفتوحًا لحين توفر الأسماء الرسمية للمقررات الاختيارية وتوصيفاتها ومواد ممثلة مصرح بها تبرر التغطية أو تغييرًا معتمدًا في المخطط. وتُعد أنواع الكتل الـ 28 مرشحة فقط.

## مواءمة تخطيط التنفيذ — 2026-12-02 (Implementation planning alignment — 2026-12-02)

تُدرج وثيقة الخطة الدراسية (PDF) خانات ساعات معتمدة للمقررات الاختيارية دون أسماء مواد، ولا تُظهر معرّفات رقمية لبعض المواد الجامعية بما فيها `English` و`Arabic` و`Human Rights`. يجب إبقاء تلك المدخلات معلقة لحين الحصول على أدلة رسمية من الدليل الجامعي. ويُمنع استيراد تعليقات المتطلبات السابقة التاريخية الواردة فيها إلى منصة SIM (`D03`).
