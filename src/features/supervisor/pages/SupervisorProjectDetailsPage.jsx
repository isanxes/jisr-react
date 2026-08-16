import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import {
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  FolderKanban,
  GitBranch,
  LoaderCircle,
  RefreshCw,
  UserRound,
  UsersRound,
  PlusCircle,
  UserPlus,
  ClipboardCheck,
} from "lucide-react";

import { getApiErrorMessage } from "../../../api/apiError";
import { getSupervisorProjectDetails } from "../api/projectAssignmentsApi";
import {
  approveTask,
  requestTaskRevision,
  startTaskReview,
} from "../api/assignmentTasksApi";
import "../supervisorProjectDetails.css";

const projectStatusLabels = {
  assigned: "مُسند",
  in_progress: "قيد التنفيذ",
  under_review: "قيد المراجعة",
  completed: "مكتمل",
};

const taskStatusLabels = {
  todo: "بانتظار البدء",
  in_progress: "قيد التنفيذ",
  submitted: "تم التسليم",
  under_review: "قيد المراجعة",
  revision_requested: "مطلوب تعديل",
  done: "مكتملة",
};

const projectLevelLabels = {
  Beginner: "مبتدئ",
  Intermediate: "متوسط",
  Advanced: "متقدم",
};

function getTasks(project) {
  return Array.isArray(project?.assignment_tasks?.tasks)
    ? project.assignment_tasks.tasks
    : [];
}

function getStatusClassName(status, prefix) {
  const normalizedStatus = String(status || "unknown")
    .toLowerCase()
    .replaceAll("_", "-");

  return `${prefix}-${normalizedStatus}`;
}

function formatDate(value) {
  if (!value) {
    return "غير محدد";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "غير محدد";
  }

  return new Intl.DateTimeFormat("ar-SY", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

function formatDateTime(value) {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat("ar-SY", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
  }).format(date);
}

export default function SupervisorProjectDetailsPage() {
  const { assignmentId } = useParams();

  const [project, setProject] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [reviewingTaskId, setReviewingTaskId] = useState(null);
const [taskActionError, setTaskActionError] = useState("");
const [taskActionId, setTaskActionId] = useState(null);
const [revisionTask, setRevisionTask] = useState(null);
const [revisionFeedback, setRevisionFeedback] = useState("");

  const loadProjectDetails = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      setErrorMessage("");

      try {
        const response = await getSupervisorProjectDetails(assignmentId);

        if (!response?.success) {
          setProject(null);
          setErrorMessage(
            response?.message || "تعذر جلب تفاصيل المشروع."
          );
          return;
        }

        setProject(response.data);
      } catch (error) {
        setProject(null);
        setErrorMessage(getApiErrorMessage(error));
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [assignmentId]
  );

  useEffect(() => {
    loadProjectDetails();
  }, [loadProjectDetails]);

  const projectMetrics = useMemo(() => {
    const tasks = getTasks(project);

    const completedTasks = tasks.filter(
      (task) => task.status === "done"
    ).length;

    const unassignedTasks = tasks.filter(
      (task) => !task.assigned_student?.id
    ).length;

    const progress = Math.min(
      Math.max(Number(project?.progress_percentage) || 0, 0),
      100
    );

    return {
      tasks,
      completedTasks,
      unassignedTasks,
      progress,
    };
  }, [project]);

  async function handleStartReview(task) {
  if (task.status !== "submitted") {
    return;
  }

  const confirmed = window.confirm(
    `هل تريد بدء تقييم المهمة: "${task.title}"؟`
  );

  if (!confirmed) {
    return;
  }

  setReviewingTaskId(task.id);
  setTaskActionError("");

  try {
    const response = await startTaskReview(task.id);

    if (!response?.success) {
      setTaskActionError(
        response?.message || "تعذر بدء تقييم المهمة."
      );

      return;
    }

    setProject((currentProject) => {
      if (!currentProject) {
        return currentProject;
      }

      const currentTasks = getTasks(currentProject);

      return {
        ...currentProject,
        assignment_tasks: {
          ...(currentProject.assignment_tasks || {}),
          tasks: currentTasks.map((currentTask) =>
            currentTask.id === task.id
              ? {
                  ...currentTask,
                  ...response.data,
                  assigned_student:
                    response.data?.assigned_student ??
                    currentTask.assigned_student,
                }
              : currentTask
          ),
        },
      };
    });
  } catch (error) {
    setTaskActionError(getApiErrorMessage(error));
  } finally {
    setReviewingTaskId(null);
  }
}
function updateTaskLocally(taskId, updatedTask) {
  setProject((currentProject) => {
    if (!currentProject) {
      return currentProject;
    }

    const currentTasks = getTasks(currentProject);

    return {
      ...currentProject,
      assignment_tasks: {
        ...(currentProject.assignment_tasks || {}),
        tasks: currentTasks.map((currentTask) =>
          currentTask.id === taskId
            ? {
                ...currentTask,
                ...updatedTask,
                assigned_student:
                  updatedTask?.assigned_student ??
                  currentTask.assigned_student,
              }
            : currentTask
        ),
      },
    };
  });
}

async function handleApproveTask(task) {
  if (task.status !== "under_review") {
    return;
  }

  const confirmed = window.confirm(
    `هل أنت متأكد من اعتماد المهمة: "${task.title}"؟`
  );

  if (!confirmed) {
    return;
  }

  setTaskActionId(`approve-${task.id}`);
  setTaskActionError("");

  try {
    const response = await approveTask(task.id);

    if (!response?.success) {
      setTaskActionError(
        response?.message || "تعذر اعتماد المهمة."
      );

      return;
    }

    updateTaskLocally(task.id, response.data);
  } catch (error) {
    setTaskActionError(getApiErrorMessage(error));
  } finally {
    setTaskActionId(null);
  }
}

function openRevisionDialog(task) {
  if (task.status !== "under_review") {
    return;
  }

  setTaskActionError("");
  setRevisionTask(task);
  setRevisionFeedback(task.supervisor_feedback || "");
}

function closeRevisionDialog() {
  if (taskActionId) {
    return;
  }

  setRevisionTask(null);
  setRevisionFeedback("");
}

async function handleRequestRevision(event) {
  event.preventDefault();

  if (!revisionTask) {
    return;
  }

  const feedback = revisionFeedback.trim();

  if (!feedback) {
    setTaskActionError(
      "اكتب ملاحظات واضحة للطالب قبل طلب التعديل."
    );

    return;
  }

  setTaskActionId(`revision-${revisionTask.id}`);
  setTaskActionError("");

  try {
    const response = await requestTaskRevision(
      revisionTask.id,
      feedback
    );

    if (!response?.success) {
      setTaskActionError(
        response?.message || "تعذر إرسال طلب التعديل."
      );

      return;
    }

    updateTaskLocally(revisionTask.id, response.data);

    setRevisionTask(null);
    setRevisionFeedback("");
  } catch (error) {
    setTaskActionError(getApiErrorMessage(error));
  } finally {
    setTaskActionId(null);
  }
}
  if (isLoading) {
    return (
      <section className="project-details-state-card">
        <LoaderCircle size={29} className="project-details-spinner" />

        <div>
          <h2>جاري تحميل تفاصيل المشروع</h2>
          <p>يتم الآن جلب المهام وحالة التنفيذ من الخادم.</p>
        </div>
      </section>
    );
  }

  if (errorMessage) {
    return (
      <section className="project-details-state-card is-error">
        <AlertCircle size={29} />

        <div>
          <h2>تعذر تحميل تفاصيل المشروع</h2>
          <p>{errorMessage}</p>
        </div>

        <button
          type="button"
          className="project-details-retry-button"
          onClick={() => loadProjectDetails()}
        >
          إعادة المحاولة
        </button>
      </section>
    );
  }

  if (!project) {
    return null;
  }

  const projectTitle =
    project.project_template?.title || `مشروع رقم ${project.id}`;

  const projectLevel =
    projectLevelLabels[project.project_template?.level] ||
    project.project_template?.level ||
    "غير محدد";

  const projectStatus =
    projectStatusLabels[project.status] ||
    project.status ||
    "غير محددة";

const templateId = project.project_template?.id;
  return (
    <section className="supervisor-project-details-page">
  <div className="project-details-header-actions">
  {templateId && (
    <Link
      to={`/supervisor/projects/${project.id}/tasks/create`}
      className="project-create-task-link"
    >
      <PlusCircle size={18} />
      إنشاء مهمة
    </Link>

    
  )}
  <Link
  to={`/supervisor/projects/${project.id}/final-evaluation`}
  className="project-final-evaluation-link"
>
  <BarChart3 size={18} />
  عرض التقييم النهائي
</Link>

  <button
    type="button"
    className="project-details-refresh-button"
    onClick={() => loadProjectDetails(true)}
    disabled={isRefreshing}
  >
    {isRefreshing ? (
      <LoaderCircle
        size={18}
        className="project-details-spinner"
      />
    ) : (
      <RefreshCw size={18} />
    )}

    تحديث البيانات
  </button>
</div>

      <section className="project-details-hero">
        <div className="project-details-hero-copy">
          <div className="project-details-badges">
            <span className="project-level-badge">{projectLevel}</span>

            <span
              className={[
                "project-status-badge",
                getStatusClassName(project.status, "project-status"),
              ].join(" ")}
            >
              {projectStatus}
            </span>
          </div>

          <div className="project-details-meta">
            <span>
              <CalendarDays size={16} />
              أُنشئ أو أُسند في: {formatDate(project.assigned_at)}
            </span>

            <span>
              <FolderKanban size={16} />
              معرّف القالب: #{project.project_template?.id || "—"}
            </span>
          </div>
        </div>

        <div className="project-details-progress-box">
          <span>نسبة الإنجاز</span>
          <strong>{projectMetrics.progress}%</strong>

          <div className="project-details-progress-track">
            <span
              style={{
                width: `${projectMetrics.progress}%`,
              }}
            />
          </div>
        </div>
      </section>

      <section className="project-summary-grid">
        <article>
          <ClipboardList size={21} />
          <span>إجمالي المهام</span>
          <strong>{projectMetrics.tasks.length}</strong>
        </article>

        <article>
          <CheckCircle2 size={21} />
          <span>المهام المكتملة</span>
          <strong>{projectMetrics.completedTasks}</strong>
        </article>

        <article>
          <UsersRound size={21} />
          <span>مهام بانتظار التوزيع</span>
          <strong>{projectMetrics.unassignedTasks}</strong>
        </article>

        <article>
          <Clock3 size={21} />
          <span>حالة المشروع</span>
          <strong>{projectStatus}</strong>
        </article>
      </section>

 <section className="project-next-stage-card">
  <div className="project-next-stage-icon">
    <UsersRound size={23} />
  </div>

  <div>
    <h3>إدارة المتقدمين وفريق المشروع</h3>

    <p>
      راجع طلبات التقديم، ثم اعرض أعضاء الفريق المقبولين قبل توزيع
      المهام عليهم.
    </p>
  </div>

  <div className="project-next-stage-actions">
    {templateId && (
      <Link
        to={`/supervisor/projects/${project.id}/applications/${templateId}`}
        className="project-applications-link"
      >
        طلبات التقديم
        <ArrowLeft size={17} />
      </Link>
    )}

    <Link
      to={`/supervisor/projects/${project.id}/students`}
      className="project-active-students-link"
    >
      الطلاب المقبولون
      <UsersRound size={17} />
    </Link>
  </div>
</section>

      <section className="project-tasks-section">
        <div className="project-tasks-section-heading">
          <div>
            <span>مهام المشروع</span>
            <h3>المهام وحالة التنفيذ</h3>
          </div>

          <strong>{projectMetrics.tasks.length} مهمة</strong>
        </div>
{taskActionError && (
  <div className="project-task-action-error">
    <AlertCircle size={18} />
    <span>{taskActionError}</span>
  </div>
)}
        {projectMetrics.tasks.length === 0 ? (
          <div className="project-tasks-empty-state">
            <ClipboardList size={30} />

            <div>
              <h4>لا توجد مهام ضمن هذا المشروع حتى الآن</h4>
              <p>
                بعد إدارة طلبات التقديم وقبول الطلاب، سنضيف المهام
                ونوزعها على أعضاء الفريق المقبولين.
              </p>
            </div>
          </div>
        ) : (
          <div className="project-tasks-list">
            {projectMetrics.tasks.map((task) => {
              const taskStatus =
                taskStatusLabels[task.status] ||
                task.status ||
                "غير محددة";

              const taskDates = [
                {
                  label: "بدأت",
                  value: formatDateTime(task.started_at),
                },
                {
                  label: "سُلّمت",
                  value: formatDateTime(task.submitted_at),
                },
                {
                  label: "رُوجعت",
                  value: formatDateTime(task.reviewed_at),
                },
                {
                  label: "اكتملت",
                  value: formatDateTime(task.completed_at),
                },
              ].filter((item) => item.value);

              return (
                <article className="project-task-card" key={task.id}>
                  <div className="project-task-top">
                    <div>
                      <span className="project-task-order">
                        المهمة #{task.order_index}
                      </span>

                      <h4>{task.title}</h4>

                      <p>{task.description || "لا يوجد وصف للمهمة."}</p>
                    </div>

                    <span
                      className={[
                        "task-status-badge",
                        getStatusClassName(task.status, "task-status"),
                      ].join(" ")}
                    >
                      {taskStatus}
                    </span>
                  </div>

                  <div className="project-task-info-grid">
                    <div>
                      <UserRound size={18} />
                      <span>الطالب المسؤول</span>
                      <strong>
                        {task.assigned_student?.name ||
                          "لم تُسند بعد"}
                      </strong>
                    </div>

                    <div>
                      <Clock3 size={18} />
                      <span>المدة المقدرة</span>
                      <strong>
                        {task.estimated_hours
                          ? `${task.estimated_hours} ساعات`
                          : "غير محددة"}
                      </strong>
                    </div>

                    <div>
                      <GitBranch size={18} />
                      <span>الفرع أو الرابط</span>
                      <strong>
                        {task.github_branch_or_link || "غير محدد"}
                      </strong>
                    </div>
                  </div>

                  {task.supervisor_feedback && (
                    <div className="project-task-feedback">
                      <strong>ملاحظات المشرف:</strong>
                      <p>{task.supervisor_feedback}</p>
                    </div>
                  )}

                  {taskDates.length > 0 && (
                    <div className="project-task-dates">
                      {taskDates.map((date) => (
                        <span key={date.label}>
                          {date.label}: <strong>{date.value}</strong>
                        </span>
                      ))}
                    </div>
                  )}
         <div className="project-task-actions">
  {!task.assigned_student?.id ? (
    <Link
      to={`/supervisor/projects/${project.id}/tasks/${task.id}/assign-student`}
      className="project-task-assign-link"
    >
      <UserPlus size={17} />
      تعيين طالب للمهمة
    </Link>
  ) : task.status === "submitted" ? (
    <button
      type="button"
      className="project-task-review-button"
      onClick={() => handleStartReview(task)}
      disabled={reviewingTaskId === task.id}
    >
      {reviewingTaskId === task.id ? (
        <LoaderCircle
          size={17}
          className="project-details-spinner"
        />
      ) : (
        <ClipboardCheck size={17} />
      )}

      {reviewingTaskId === task.id
        ? "جاري بدء التقييم..."
        : "بدء التقييم"}
    </button>
) : task.status === "under_review" ? (
  <div className="project-task-review-actions">
    <button
      type="button"
      className="project-task-approve-button"
      onClick={() => handleApproveTask(task)}
      disabled={Boolean(taskActionId)}
    >
      {taskActionId === `approve-${task.id}` ? (
        <LoaderCircle
          size={17}
          className="project-details-spinner"
        />
      ) : (
        <CheckCircle2 size={17} />
      )}

      {taskActionId === `approve-${task.id}`
        ? "جاري الاعتماد..."
        : "اعتماد المهمة"}
    </button>

    <button
      type="button"
      className="project-task-revision-button"
      onClick={() => openRevisionDialog(task)}
      disabled={Boolean(taskActionId)}
    >
      <AlertCircle size={17} />
      طلب تعديل
    </button>
  </div>
) : (
    <span className="project-task-assigned-note">
      <UserRound size={16} />
      تم تعيين المهمة إلى {task.assigned_student.name}
    </span>
  )}
</div>

                </article>
              );
            })}
          </div>
        )}
      </section>
      {revisionTask && (
  <div className="revision-dialog-overlay">
    <section
      className="revision-dialog-card"
      role="dialog"
      aria-modal="true"
      aria-labelledby="revision-dialog-title"
    >
      <div className="revision-dialog-header">
        <div>
          <span>طلب تعديل من الطالب</span>

          <h3 id="revision-dialog-title">
            {revisionTask.title}
          </h3>

          <p>
            اكتب ملاحظات واضحة حتى يعرف الطالب ما المطلوب تعديله
            قبل إعادة تسليم المهمة.
          </p>
        </div>

        <button
          type="button"
          className="revision-dialog-close-button"
          onClick={closeRevisionDialog}
          disabled={Boolean(taskActionId)}
        >
          إلغاء
        </button>
      </div>

      {taskActionError && (
        <div className="revision-dialog-error">
          <AlertCircle size={18} />
          <span>{taskActionError}</span>
        </div>
      )}

      <form
        className="revision-dialog-form"
        onSubmit={handleRequestRevision}
      >
        <label className="revision-dialog-field">
          <span>ملاحظات المشرف *</span>

          <textarea
            value={revisionFeedback}
            onChange={(event) =>
              setRevisionFeedback(event.target.value)
            }
            placeholder="مثال: يرجى إضافة التحقق من صحة البيانات، معالجة الأخطاء، وإرفاق رابط الـ Pull Request بعد التعديل."
            rows="6"
            disabled={Boolean(taskActionId)}
          />
        </label>

        <div className="revision-dialog-actions">
          <button
            type="button"
            className="revision-dialog-cancel-button"
            onClick={closeRevisionDialog}
            disabled={Boolean(taskActionId)}
          >
            إلغاء
          </button>

          <button
            type="submit"
            className="revision-dialog-submit-button"
            disabled={Boolean(taskActionId)}
          >
            {taskActionId === `revision-${revisionTask.id}` ? (
              <LoaderCircle
                size={18}
                className="project-details-spinner"
              />
            ) : (
              <AlertCircle size={18} />
            )}

            {taskActionId === `revision-${revisionTask.id}`
              ? "جاري إرسال الطلب..."
              : "إرسال طلب التعديل"}
          </button>
        </div>
      </form>
    </section>
  </div>
)}
    </section>
  );
}