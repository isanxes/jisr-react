import { useState } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Layers3,
  LoaderCircle,
  Sparkles,
} from "lucide-react";

import { getApiErrorMessage } from "../../../api/apiError";
import { createProjectTemplate } from "../api/projectTemplatesApi";
import "../projectTemplateCreate.css";

const initialForm = {
  title: "",
  description: "",
  level: "Beginner",
  expectedOutcome: "",
};

const projectLevels = [
  {
    value: "Beginner",
    label: "مبتدئ",
    description: "مناسب للطلاب في بداية رحلتهم العملية.",
  },
  {
    value: "Intermediate",
    label: "متوسط",
    description: "يتطلب معرفة سابقة وتطبيقًا عمليًا أوسع.",
  },
  {
    value: "Advanced",
    label: "متقدم",
    description: "مناسب للمشاريع المركبة والمهارات المتقدمة.",
  },
];

export default function ProjectTemplateCreatePage() {
  const [form, setForm] = useState(initialForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [createdTemplate, setCreatedTemplate] = useState(null);

  const selectedLevel = projectLevels.find(
    (level) => level.value === form.level
  );

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));
  }

  function resetForm() {
    setForm(initialForm);
    setFormError("");
    setSuccessMessage("");
    setCreatedTemplate(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setIsSubmitting(true);
    setFormError("");
    setSuccessMessage("");
    setCreatedTemplate(null);

    try {
      const response = await createProjectTemplate(form);

      if (!response?.success) {
        setFormError(
          response?.message || "تعذر إنشاء قالب المشروع. حاول مرة أخرى."
        );
        return;
      }

      setSuccessMessage(
        response.message || "تم إنشاء قالب المشروع بنجاح."
      );

      setCreatedTemplate(response.data);
      setForm(initialForm);
    } catch (error) {
      setFormError(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="project-template-create-page">
      <div className="project-template-page-header">
        <div>
          <span className="project-template-kicker">
            إدارة المشاريع
          </span>

          <h2>إنشاء قالب مشروع جديد</h2>

          <p>
           أنشئ مشروعًا واضحًا ومنظمًا ليتمكن الطلاب المناسبون من التقدم عليه.
          </p>
        </div>

      <Link
  to="/supervisor/projects"
  className="back-to-templates-link"
>
  <ArrowRight size={18} />
  العودة إلى مشاريعي
</Link>

      </div>

      {successMessage && createdTemplate ? (
        <section className="project-template-success-card">
          <div className="success-icon-wrapper">
            <CheckCircle2 size={34} />
          </div>

          <div className="success-card-content">
            <span>تم الإنشاء بنجاح</span>

            <h3>{createdTemplate.title}</h3>

            <p>{successMessage}</p>

            <div className="created-template-meta">
              <span>
                رقم القالب: #{createdTemplate.id}
              </span>

              <span>
                المستوى:{" "}
                {
                  projectLevels.find(
                    (level) =>
                      level.value === createdTemplate.level
                  )?.label
                }
              </span>
            </div>

          <div className="success-card-actions">
  <button
    type="button"
    className="secondary-action-button"
    onClick={resetForm}
  >
    إنشاء مشروع جديد
  </button>

  <Link
    to="/supervisor/projects"
    className="primary-action-link"
  >
    الذهاب إلى مشاريعي
  </Link>
</div>
          </div>
        </section>
      ) : (
        <div className="project-template-form-layout">
          <form
            className="project-template-form-card"
            onSubmit={handleSubmit}
          >
            <div className="form-card-heading">
              <div className="form-heading-icon">
                <FileText size={22} />
              </div>

              <div>
                <h3>بيانات المشروع</h3>
                <p>
                  أضف المعلومات الأساسية التي سيراها الطلاب لاحقًا.
                </p>
              </div>
            </div>

            {formError && (
              <p className="project-template-error-message">
                {formError}
              </p>
            )}

            <div className="project-template-form-fields">
              <label>
                عنوان المشروع
                <input
                  type="text"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="مثال: مشروع REST API باستخدام Laravel"
                  required
                />
              </label>

              <label>
                مستوى المشروع
                <select
                  name="level"
                  value={form.level}
                  onChange={handleChange}
                  required
                >
                  {projectLevels.map((level) => (
                    <option key={level.value} value={level.value}>
                      {level.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="full-width-field">
                وصف المشروع
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="اشرح فكرة المشروع، دوره، وما المطلوب من الطلاب تنفيذه."
                  rows="5"
                  required
                />
              </label>

              <label className="full-width-field">
                النتائج المتوقعة
                <textarea
                  name="expectedOutcome"
                  value={form.expectedOutcome}
                  onChange={handleChange}
                  placeholder="مثال: تطبيق عملي مكتمل مع المصادقة، CRUD، التحقق من البيانات والاختبارات."
                  rows="4"
                  required
                />
              </label>
            </div>

            <div className="project-template-form-footer">
              <button
                type="button"
                className="cancel-form-button"
                onClick={resetForm}
                disabled={isSubmitting}
              >
                مسح البيانات
              </button>

              <button
                type="submit"
                className="create-project-submit-button"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <LoaderCircle size={19} className="spinner-icon" />
                    جاري إنشاء المشروع...
                  </>
                ) : (
                  <>
                    <Sparkles size={19} />
                    إنشاء قالب المشروع
                  </>
                )}
              </button>
            </div>
          </form>

          <aside className="project-level-guide-card">
            <div className="guide-card-icon">
              <Layers3 size={22} />
            </div>

            <h3>اختيار المستوى المناسب</h3>

            <p>
              حدد مستوى المشروع بحسب المعرفة والخبرة التي يحتاجها الطالب.
            </p>

            <div className="level-guide-list">
              {projectLevels.map((level) => (
                <button
                  type="button"
                  key={level.value}
                  className={[
                    "level-guide-item",
                    form.level === level.value ? "is-selected" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={() =>
                    setForm((currentForm) => ({
                      ...currentForm,
                      level: level.value,
                    }))
                  }
                >
                  <strong>{level.label}</strong>
                  <span>{level.description}</span>
                </button>
              ))}
            </div>

            <div className="selected-level-note">
              <span>المستوى المختار الآن</span>
              <strong>{selectedLevel?.label}</strong>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}