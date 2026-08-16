import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  FolderKanban,
  GitBranch,
  LoaderCircle,
  Save,
} from "lucide-react";

import { getApiErrorMessage } from "../../../api/apiError";
import { getSupervisorProjectDetails } from "../api/projectAssignmentsApi";
import { createProjectTask } from "../api/projectTemplatesApi";
import "../projectTaskCreate.css";

const initialForm = {
  title: "",
  description: "",
  estimatedHours: "",
  githubBranchOrLink: "",
  orderIndex: "1",
};

function getTasks(project) {
  return Array.isArray(project?.assignment_tasks?.tasks)
    ? project.assignment_tasks.tasks
    : [];
}

function getNextOrderIndex(project) {
  const tasks = getTasks(project);

  if (tasks.length === 0) {
    return 1;
  }

  const maxOrderIndex = Math.max(
    ...tasks.map((task) => Number(task.order_index) || 0)
  );

  return maxOrderIndex + 1;
}

export default function ProjectTaskCreatePage() {
  const { assignmentId } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [formData, setFormData] = useState(initialForm);
  const [isLoadingProject, setIsLoadingProject] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successData, setSuccessData] = useState(null);

  const loadProjectContext = useCallback(async () => {
    setIsLoadingProject(true);
    setErrorMessage("");

    try {
      const response = await getSupervisorProjectDetails(assignmentId);

      if (!response?.success || !response?.data) {
        setProject(null);
        setErrorMessage(
          response?.message || "تعذر جلب بيانات المشروع."
        );
        return;
      }

      const loadedProject = response.data;

      if (!loadedProject.project_template?.id) {
        setProject(null);
        setErrorMessage(
          "لا يمكن إنشاء مهمة لأن قالب المشروع غير متوفر."
        );
        return;
      }

      setProject(loadedProject);

      setFormData((currentForm) => ({
        ...currentForm,
        orderIndex: String(getNextOrderIndex(loadedProject)),
      }));
    } catch (error) {
      setProject(null);
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setIsLoadingProject(false);
    }
  }, [assignmentId]);

  useEffect(() => {
    loadProjectContext();
  }, [loadProjectContext]);

  const projectTitle = useMemo(() => {
    return (
      project?.project_template?.title ||
      `مشروع رقم ${assignmentId}`
    );
  }, [assignmentId, project]);

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!project?.project_template?.id) {
      setErrorMessage(
        "لا يمكن إرسال المهمة لأن قالب المشروع غير متوفر."
      );
      return;
    }

    if (!formData.title.trim()) {
      setErrorMessage("أدخل عنوان المهمة.");
      return;
    }

    if (!formData.description.trim()) {
      setErrorMessage("أدخل وصفًا واضحًا للمهمة.");
      return;
    }

    if (
      !formData.estimatedHours ||
      Number(formData.estimatedHours) <= 0
    ) {
      setErrorMessage("أدخل عدد ساعات تقديري أكبر من صفر.");
      return;
    }

    if (
      !formData.orderIndex ||
      Number(formData.orderIndex) <= 0
    ) {
      setErrorMessage("ترتيب المهمة يجب أن يكون أكبر من صفر.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const response = await createProjectTask(
        project.project_template.id,
        formData
      );

      if (!response?.success) {
        setErrorMessage(
          response?.message || "تعذر إنشاء المهمة."
        );
        return;
      }

      setSuccessData(response.data);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoadingProject) {
    return (
      <section className="task-create-state-card">
        <LoaderCircle size={29} className="task-create-spinner" />

        <div>
          <h2>جاري تجهيز نموذج المهمة</h2>
          <p>يتم جلب قالب المشروع وترتيب المهمة التالي.</p>
        </div>
      </section>
    );
  }

  if (errorMessage && !project) {
    return (
      <section className="task-create-state-card is-error">
        <AlertCircle size={29} />

        <div>
          <h2>تعذر فتح صفحة إنشاء المهمة</h2>
          <p>{errorMessage}</p>
        </div>

        <button
          type="button"
          className="task-create-retry-button"
          onClick={loadProjectContext}
        >
          إعادة المحاولة
        </button>
      </section>
    );
  }

  if (successData) {
    return (
      <section className="task-create-success-card">
        <div className="task-create-success-icon">
          <CheckCircle2 size={31} />
        </div>

        <div>
          <span>تم إنشاء المهمة بنجاح</span>
          <h2>{successData.title}</h2>

          <p>
            أصبحت المهمة مرتبطة بقالب المشروع. ارجع الآن إلى تفاصيل
            المشروع وتأكد أنها ظهرت ضمن قائمة المهام قبل تعيين طالب لها.
          </p>
        </div>

        <div className="task-create-success-actions">
          <button
            type="button"
            className="task-create-secondary-button"
            onClick={() => {
              setSuccessData(null);
              setFormData({
                ...initialForm,
                orderIndex: String(
                  Number(successData.order_index || 0) + 1
                ),
              });
            }}
          >
            إنشاء مهمة أخرى
          </button>

          <Link
            to={`/supervisor/projects/${assignmentId}`}
            className="task-create-primary-link"
          >
            العودة إلى تفاصيل المشروع
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="project-task-create-page">
      <div className="task-create-header">
        <div>
          <Link
            to={`/supervisor/projects/${assignmentId}`}
            className="task-create-back-link"
          >
            <ArrowRight size={18} />
            العودة إلى تفاصيل المشروع
          </Link>

          <span className="task-create-kicker">
            المشروع رقم #{assignmentId}
          </span>

          <h2>إنشاء مهمة جديدة</h2>

          <p>
            ستضاف المهمة إلى مشروع <strong>{projectTitle}</strong>، ثم
            يمكن تعيينها لاحقًا إلى طالب من أعضاء الفريق المقبولين.
          </p>
        </div>

        <div className="task-create-project-summary">
          <FolderKanban size={21} />
          <div>
            <span>قالب المشروع</span>
            <strong>{project.project_template?.title}</strong>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="task-create-inline-error">
          <AlertCircle size={18} />
          <span>{errorMessage}</span>
        </div>
      )}

      <form className="task-create-form-card" onSubmit={handleSubmit}>
        <div className="task-create-form-heading">
          <div className="task-create-heading-icon">
            <ClipboardList size={22} />
          </div>

          <div>
            <h3>بيانات المهمة</h3>
            <p>
              اكتب المهمة بحيث يفهم الطالب المطلوب منه دون الحاجة إلى
              شرح إضافي.
            </p>
          </div>
        </div>

        <div className="task-create-fields-grid">
          <label className="task-create-field task-create-field-full">
            <span>عنوان المهمة *</span>

            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="مثال: بناء واجهات المصادقة"
              disabled={isSubmitting}
            />
          </label>

          <label className="task-create-field task-create-field-full">
            <span>وصف المهمة *</span>

            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="اشرح المطلوب، المخرجات المتوقعة، وأي شروط مهمة."
              rows="6"
              disabled={isSubmitting}
            />
          </label>

          <label className="task-create-field">
            <span>الساعات التقديرية *</span>

            <input
              type="number"
              name="estimatedHours"
              value={formData.estimatedHours}
              onChange={handleChange}
              min="1"
              step="1"
              placeholder="مثال: 4"
              disabled={isSubmitting}
            />
          </label>

          <label className="task-create-field">
            <span>ترتيب المهمة *</span>

            <input
              type="number"
              name="orderIndex"
              value={formData.orderIndex}
              onChange={handleChange}
              min="1"
              step="1"
              disabled={isSubmitting}
            />
          </label>

          <label className="task-create-field task-create-field-full">
            <span>رابط GitHub أو اسم Branch</span>

            <div className="task-create-input-with-icon">
              <GitBranch size={18} />

              <input
                type="text"
                name="githubBranchOrLink"
                value={formData.githubBranchOrLink}
                onChange={handleChange}
                placeholder="مثال: feature/auth أو رابط المستودع"
                disabled={isSubmitting}
              />
            </div>
          </label>
        </div>

        <div className="task-create-form-footer">
          <p>
            ستُنشأ المهمة بحالة <strong>todo</strong> تلقائيًا.
          </p>

          <button
            type="submit"
            className="task-create-submit-button"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <LoaderCircle
                size={18}
                className="task-create-spinner"
              />
            ) : (
              <Save size={18} />
            )}

            {isSubmitting ? "جاري إنشاء المهمة..." : "إنشاء المهمة"}
          </button>
        </div>
      </form>
    </section>
  );
}