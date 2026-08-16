import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FolderKanban,
  LoaderCircle,
  PlusCircle,
  RefreshCw,
  UserRoundCheck,
  ArrowLeft,
} from "lucide-react";

import { getApiErrorMessage } from "../../../api/apiError";
import { getSupervisorProjects } from "../api/projectAssignmentsApi";
import "../supervisorProjects.css";

const projectStatusLabels = {
  assigned: "مُسند",
  in_progress: "قيد التنفيذ",
  under_review: "قيد المراجعة",
  completed: "مكتمل",
};

const projectLevelLabels = {
  Beginner: "مبتدئ",
  Intermediate: "متوسط",
  Advanced: "متقدم",
};

function getProjectTasks(project) {
  return Array.isArray(project?.assignment_tasks?.tasks)
    ? project.assignment_tasks.tasks
    : [];
}

function getStatusClassName(status) {
  const normalizedStatus = String(status || "unknown")
    .toLowerCase()
    .replaceAll("_", "-");

  return `status-${normalizedStatus}`;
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

export default function SupervisorProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const loadProjects = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    setErrorMessage("");

    try {
      const response = await getSupervisorProjects();

      if (!response?.success) {
        setProjects([]);
        setErrorMessage(
          response?.message || "تعذر جلب المشاريع في الوقت الحالي."
        );
        return;
      }

      setProjects(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      setProjects([]);
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const projectsWithMetrics = useMemo(() => {
    return projects.map((project) => {
      const tasks = getProjectTasks(project);

      const completedTasks = tasks.filter(
        (task) => task.status === "done"
      ).length;

      const unassignedTasks = tasks.filter(
        (task) => !task.assigned_student?.id
      ).length;

      return {
        ...project,
        tasks,
        completedTasks,
        unassignedTasks,
      };
    });
  }, [projects]);

  return (
    <section className="supervisor-projects-page">
      <div className="projects-page-header">
        <div>
          <span className="projects-page-kicker">إدارة المشاريع</span>

          <h2>مشاريعي</h2>

          <p>
            راقب جميع المشاريع التي أنشأتها، وتابع المهام وحالة التنفيذ
            قبل الانتقال إلى طلبات التقديم وتوزيع العمل.
          </p>
        </div>

        <div className="projects-header-actions">
          <button
            type="button"
            className="projects-refresh-button"
            onClick={() => loadProjects(true)}
            disabled={isLoading || isRefreshing}
          >
            {isRefreshing ? (
              <LoaderCircle size={18} className="projects-spinner" />
            ) : (
              <RefreshCw size={18} />
            )}

            تحديث
          </button>

          <Link
            to="/supervisor/project-templates/create"
            className="projects-create-button"
          >
            <PlusCircle size={19} />
            إنشاء مشروع
          </Link>
        </div>
      </div>

      {isLoading ? (
        <section className="projects-state-card">
          <LoaderCircle size={28} className="projects-spinner" />

          <div>
            <h3>جاري تحميل المشاريع</h3>
            <p>يتم الآن جلب مشاريع المشرف من الخادم.</p>
          </div>
        </section>
      ) : errorMessage ? (
        <section className="projects-state-card is-error">
          <AlertCircle size={28} />

          <div>
            <h3>تعذر تحميل المشاريع</h3>
            <p>{errorMessage}</p>
          </div>

          <button
            type="button"
            className="projects-retry-button"
            onClick={() => loadProjects()}
          >
            إعادة المحاولة
          </button>
        </section>
      ) : projectsWithMetrics.length === 0 ? (
        <section className="projects-empty-card">
          <div className="projects-empty-icon">
            <FolderKanban size={30} />
          </div>

          <div>
            <h3>لا توجد مشاريع بعد</h3>

            <p>
              أنشئ أول مشروع، وبعدها سيتمكن الطلاب من التقدم عليه.
            </p>
          </div>

          <Link
            to="/supervisor/project-templates/create"
            className="projects-create-button"
          >
            <PlusCircle size={19} />
            إنشاء مشروع
          </Link>
        </section>
      ) : (
        <div className="projects-grid">
          {projectsWithMetrics.map((project) => {
            const projectTitle =
              project.project_template?.title ||
              `مشروع رقم ${project.id}`;

            const projectLevel =
              projectLevelLabels[project.project_template?.level] ||
              project.project_template?.level ||
              "غير محدد";

            const projectStatus =
              projectStatusLabels[project.status] ||
              project.status ||
              "غير محددة";

            return (
              <article className="project-card" key={project.id}>
                <div className="project-card-top">
                  <div>
                    <span className="project-reference">
                      مشروع #{project.id}
                    </span>

                    <h3>{projectTitle}</h3>

                    <span className="project-level-badge">
                      {projectLevel}
                    </span>
                  </div>

                  <span
                    className={[
                      "project-status-badge",
                      getStatusClassName(project.status),
                    ].join(" ")}
                  >
                    {projectStatus}
                  </span>
                </div>

                <div className="project-progress-block">
                  <div className="project-progress-copy">
                    <span>نسبة الإنجاز</span>
                    <strong>{project.progress_percentage ?? 0}%</strong>
                  </div>

                  <div className="project-progress-track">
                    <span
                      style={{
                        width: `${Math.min(
                          Math.max(Number(project.progress_percentage) || 0, 0),
                          100
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="project-metrics-grid">
                  <div>
                    <ClipboardList size={18} />
                    <span>إجمالي المهام</span>
                    <strong>{project.tasks.length}</strong>
                  </div>

                  <div>
                    <CheckCircle2 size={18} />
                    <span>مكتملة</span>
                    <strong>{project.completedTasks}</strong>
                  </div>

                  <div>
                    <UserRoundCheck size={18} />
                    <span>غير موزعة</span>
                    <strong>{project.unassignedTasks}</strong>
                  </div>
                </div>

                <div className="project-card-footer">
                  <span>
                    <CalendarDays size={16} />
                    أُسند في: {formatDate(project.assigned_at)}
                  </span>

                  <Link
  to={`/supervisor/projects/${project.id}`}
  className="project-details-link"
>
  فتح التفاصيل
  <ArrowLeft size={16} />
</Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}