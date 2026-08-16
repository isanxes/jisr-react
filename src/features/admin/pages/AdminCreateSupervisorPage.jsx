import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
  Shield,
} from "lucide-react";

import { getApiErrorMessage } from "../../../api/apiError";
import { createSupervisorAccount } from "../api/adminApi";
import "../adminCreateSupervisor.css";

const specializationOptions = [
  { value: "backend", label: "Backend" },
  { value: "frontend", label: "Frontend" },
  { value: "flutter", label: "Flutter" },
  { value: "ai", label: "AI" },
  { value: "devops", label: "DevOps" },
];

const initialForm = {
  name: "",
  email: "",
  password: "",
  specialization: "backend",
  isVolunteer: false,
};

export default function AdminCreateSupervisorPage() {
  const [formData, setFormData] = useState(initialForm);
  const [createdSupervisor, setCreatedSupervisor] = useState(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  function updateField(fieldName, value) {
    setFormData((current) => ({
      ...current,
      [fieldName]: value,
    }));
  }

  function validateForm() {
    if (!formData.name.trim()) {
      return "اسم المشرف مطلوب.";
    }

    if (!formData.email.trim()) {
      return "البريد الإلكتروني مطلوب.";
    }

    if (!formData.email.includes("@")) {
      return "البريد الإلكتروني غير صالح.";
    }

    if (formData.password.length < 6) {
      return "كلمة المرور يجب أن تكون 6 أحرف على الأقل.";
    }

    if (!formData.specialization) {
      return "اختصاص المشرف مطلوب.";
    }

    return "";
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const validationMessage = validateForm();

    if (validationMessage) {
      setFormError(validationMessage);
      return;
    }

    setIsSubmitting(true);
    setFormError("");
    setSuccessMessage("");
    setCreatedSupervisor(null);

    try {
      const response = await createSupervisorAccount(formData);

      if (!response?.status && !response?.success) {
        setFormError(response?.message || "تعذر إنشاء حساب المشرف.");
        return;
      }

      setCreatedSupervisor(response.data);
      setSuccessMessage(response.message || "تم إنشاء حساب المشرف بنجاح.");
      setFormData(initialForm);
    } catch (error) {
      setFormError(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="admin-create-supervisor-page">
      <div className="admin-create-supervisor-header">
        <span>إدارة المشرفين</span>

        <h2>إنشاء حساب مشرف</h2>

        <p>
          هذه الصفحة مخصصة للآدمن فقط. يتم إنشاء حساب المشرف بدون إصدار
          Token، وبعدها يدخل المشرف بنفسه من صفحة تسجيل الدخول و OTP.
        </p>
      </div>

      {successMessage && (
        <div className="admin-create-supervisor-success">
          <CheckCircle2 size={18} />
          <span>{successMessage}</span>
        </div>
      )}

      {formError && (
        <div className="admin-create-supervisor-error">
          <AlertCircle size={18} />
          <span>{formError}</span>
        </div>
      )}

      <section className="admin-create-supervisor-card">
        <form className="admin-create-supervisor-form" onSubmit={handleSubmit}>
          <label>
            <span>اسم المشرف *</span>

            <input
              type="text"
              value={formData.name}
              onChange={(event) => updateField("name", event.target.value)}
              placeholder="مثال: Ahmad Supervisor"
              disabled={isSubmitting}
            />
          </label>

          <label>
            <span>البريد الإلكتروني *</span>

            <input
              type="email"
              value={formData.email}
              onChange={(event) => updateField("email", event.target.value)}
              placeholder="supervisor@example.com"
              disabled={isSubmitting}
            />
          </label>

          <label>
            <span>كلمة المرور *</span>

            <input
              type="password"
              value={formData.password}
              onChange={(event) =>
                updateField("password", event.target.value)
              }
              placeholder="6 أحرف على الأقل"
              disabled={isSubmitting}
            />
          </label>

          <label>
            <span>الاختصاص *</span>

            <select
              value={formData.specialization}
              onChange={(event) =>
                updateField("specialization", event.target.value)
              }
              disabled={isSubmitting}
            >
              {specializationOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="admin-create-supervisor-checkbox">
            <input
              type="checkbox"
              checked={formData.isVolunteer}
              onChange={(event) =>
                updateField("isVolunteer", event.target.checked)
              }
              disabled={isSubmitting}
            />

            <span>المشرف متطوع</span>
          </label>

          <button
            type="submit"
            className="admin-create-supervisor-submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <LoaderCircle
                size={18}
                className="admin-create-supervisor-spinner"
              />
            ) : (
              <Shield size={18} />
            )}

            {isSubmitting ? "جاري الإنشاء..." : "إنشاء حساب مشرف"}
          </button>
        </form>

        {createdSupervisor && (
          <aside className="admin-created-supervisor-summary">
            <span>تم إنشاء المشرف</span>

            <h3>{createdSupervisor.name}</h3>

            <p>{createdSupervisor.email}</p>

            <div>
              <strong>الأدوار</strong>
              <small>
                {(createdSupervisor.roles || []).join("، ") || "supervisor"}
              </small>
            </div>

            <div>
              <strong>الاختصاص</strong>
              <small>
                {createdSupervisor.supervisor_profile?.specialization ||
                  "غير محدد"}
              </small>
            </div>

            <div>
              <strong>متطوع</strong>
              <small>
                {createdSupervisor.supervisor_profile?.is_volunteer
                  ? "نعم"
                  : "لا"}
              </small>
            </div>
          </aside>
        )}
      </section>
    </section>
  );
}