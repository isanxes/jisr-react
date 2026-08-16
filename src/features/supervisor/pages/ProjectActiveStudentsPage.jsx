import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import {
  AlertCircle,
  ArrowRight,
  Award,
  BadgeCheck,
  BriefcaseBusiness,
  Eye,
  LoaderCircle,
  Mail,
  RefreshCw,
  UserRound,
  UsersRound,
} from "lucide-react";

import { getApiErrorMessage } from "../../../api/apiError";
import { getProjectAssignmentEvaluations } from "../api/projectEvaluationsApi";
import { getActiveProjectStudents } from "../api/projectTeamApi";
import "../projectActiveStudents.css";

const evaluationStatusLabels = {
  draft: "مسودة",
  submitted: "بانتظار الاعتماد",
  needs_revision: "يحتاج تعديل",
  revision_needs: "يحتاج تعديل",
  approved: "معتمد",
};

function getInitials(name = "") {
  return String(name)
    .trim()
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

function getRoleLabel(role) {
  if (typeof role !== "string" || !role.trim()) {
    return "لم يُحدد الدور بعد";
  }

  return role.trim();
}

function hasDefinedRole(role) {
  return typeof role === "string" && role.trim().length > 0;
}

function getStudentStatusLabel(status) {
  const labels = {
    active: "عضو فعّال",
    inactive: "عضو غير فعّال",
  };

  return labels[status] || status || "غير محدد";
}

function getEvaluationStatusLabel(status) {
  return evaluationStatusLabels[status] || status || "غير محدد";
}

function buildEvaluationMap(evaluations) {
  return Object.fromEntries(
    evaluations
      .filter((evaluation) => evaluation?.student?.id)
      .map((evaluation) => [String(evaluation.student.id), evaluation])
  );
}

export default function ProjectActiveStudentsPage() {
  const { assignmentId } = useParams();

  const [students, setStudents] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const loadPageData = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      setErrorMessage("");

      try {
        const [studentsResponse, evaluationsResponse] =
          await Promise.all([
            getActiveProjectStudents(assignmentId),
            getProjectAssignmentEvaluations(assignmentId),
          ]);

        if (!studentsResponse?.success) {
          setStudents([]);
          setEvaluations([]);
          setErrorMessage(
            studentsResponse?.message || "تعذر جلب الطلاب المقبولين."
          );
          return;
        }

        if (!evaluationsResponse?.success) {
          setStudents([]);
          setEvaluations([]);
          setErrorMessage(
            evaluationsResponse?.message || "تعذر جلب تقييمات المشروع."
          );
          return;
        }

        setStudents(
          Array.isArray(studentsResponse.data)
            ? studentsResponse.data
            : []
        );

        setEvaluations(
          Array.isArray(evaluationsResponse.data)
            ? evaluationsResponse.data
            : []
        );
      } catch (error) {
        setStudents([]);
        setEvaluations([]);
        setErrorMessage(getApiErrorMessage(error));
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [assignmentId]
  );

  useEffect(() => {
    loadPageData();
  }, [loadPageData]);

  const evaluationByStudentId = useMemo(() => {
    return buildEvaluationMap(evaluations);
  }, [evaluations]);

  const metrics = useMemo(() => {
    const membersWithRole = students.filter((student) =>
      hasDefinedRole(student.role)
    ).length;

    const activeMembers = students.filter(
      (student) => student.status === "active"
    ).length;

    return {
      total: students.length,
      activeMembers,
      membersWithRole,
      membersWithoutRole: students.length - membersWithRole,
      evaluatedStudents: evaluations.length,
    };
  }, [students, evaluations]);

  if (isLoading) {
    return (
      <section className="active-students-state-card">
        <LoaderCircle size={29} className="active-students-spinner" />

        <div>
          <h2>جاري تحميل أعضاء الفريق</h2>
          <p>يتم الآن جلب الطلاب المقبولين وتقييمات المشروع.</p>
        </div>
      </section>
    );
  }

  if (errorMessage) {
    return (
      <section className="active-students-state-card is-error">
        <AlertCircle size={29} />

        <div>
          <h2>تعذر تحميل أعضاء الفريق</h2>
          <p>{errorMessage}</p>
        </div>

        <button
          type="button"
          className="active-students-retry-button"
          onClick={() => loadPageData()}
        >
          إعادة المحاولة
        </button>
      </section>
    );
  }

  return (
    <section className="project-active-students-page">
      <div className="active-students-page-header">
        <div>
          <Link
            to={`/supervisor/projects/${assignmentId}`}
            className="active-students-back-link"
          >
            <ArrowRight size={18} />
            العودة إلى تفاصيل المشروع
          </Link>

          <span className="active-students-page-kicker">
            المشروع رقم #{assignmentId}
          </span>

          <h2>الطلاب المقبولون</h2>

          <p>
            تعرض هذه الصفحة أعضاء الفريق الفعّالين، وتحدد من لديه
            تقييم سابق ومن يحتاج إلى إنشاء تقييم جديد.
          </p>
        </div>

        <button
          type="button"
          className="active-students-refresh-button"
          onClick={() => loadPageData(true)}
          disabled={isRefreshing}
        >
          {isRefreshing ? (
            <LoaderCircle size={18} className="active-students-spinner" />
          ) : (
            <RefreshCw size={18} />
          )}

          تحديث
        </button>
      </div>

      <section className="active-students-summary-grid">
        <article>
          <UsersRound size={21} />
          <span>إجمالي أعضاء الفريق</span>
          <strong>{metrics.total}</strong>
        </article>

        <article>
          <BadgeCheck size={21} />
          <span>الأعضاء الفعّالون</span>
          <strong>{metrics.activeMembers}</strong>
        </article>

        <article>
          <Award size={21} />
          <span>طلاب تم تقييمهم</span>
          <strong>{metrics.evaluatedStudents}</strong>
        </article>

        <article>
          <UserRound size={21} />
          <span>بدون دور محدد</span>
          <strong>{metrics.membersWithoutRole}</strong>
        </article>
      </section>

      {students.length === 0 ? (
        <section className="active-students-empty-card">
          <div className="active-students-empty-icon">
            <UsersRound size={30} />
          </div>

          <div>
            <h3>لا يوجد طلاب مقبولون في هذا المشروع حتى الآن</h3>

            <p>
              يجب قبول طالب واحد على الأقل قبل إنشاء أو عرض تقييمات.
            </p>
          </div>
        </section>
      ) : (
        <section className="active-students-list-section">
          <div className="active-students-list-heading">
            <div>
              <span>فريق المشروع</span>
              <h3>الأعضاء المقبولون والتقييمات</h3>
            </div>

            <strong>{students.length} طالب</strong>
          </div>

          <div className="active-students-list">
            {students.map((student) => {
              const evaluation =
                evaluationByStudentId[String(student.student_id)];

              return (
                <article
                  className="active-student-card"
                  key={student.student_id}
                >
                  <div className="active-student-card-top">
                    <div className="active-student-summary">
                      <div className="active-student-avatar">
                        {getInitials(student.name) || "ط"}
                      </div>

                      <div>
                        <span className="active-student-reference">
                          الطالب رقم #{student.student_id}
                        </span>

                        <h4>{student.name || "طالب غير معروف"}</h4>

                        <p>{student.email || "لا يوجد بريد إلكتروني"}</p>
                      </div>
                    </div>

                    <span
                      className={[
                        "active-student-status-badge",
                        student.status === "active"
                          ? "is-active"
                          : "is-inactive",
                      ].join(" ")}
                    >
                      {getStudentStatusLabel(student.status)}
                    </span>
                  </div>

                  <div className="active-student-info-grid">
                    <div>
                      <Mail size={17} />
                      <span>البريد الإلكتروني</span>
                      <strong>{student.email || "غير محدد"}</strong>
                    </div>

                    <div>
                      <BriefcaseBusiness size={17} />
                      <span>دور الطالب في الفريق</span>
                      <strong>{getRoleLabel(student.role)}</strong>
                    </div>
                  </div>

                  {evaluation && (
                    <div className="active-student-evaluation-preview">
                      <div>
                        <span>التقييم الحالي</span>
                        <strong>
                          {evaluation.final_grade ||
                            evaluation.total_score ||
                            "0.00"}
                          /100
                        </strong>
                      </div>

                      <span className="active-student-evaluation-status">
                        {getEvaluationStatusLabel(evaluation.status)}
                      </span>
                    </div>
                  )}

                  <div className="active-student-card-actions">
                    {evaluation ? (
                      <Link
                        to={`/supervisor/evaluations/${evaluation.id}`}
                        className="active-student-view-evaluation-link"
                      >
                        <Eye size={17} />
                        عرض التقييم
                      </Link>
                    ) : (
                      <Link
                        to={`/supervisor/projects/${assignmentId}/students/${student.student_id}/evaluation`}
                        className="active-student-evaluation-link"
                      >
                        <Award size={17} />
                        تقييم الطالب
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </section>
  );
}