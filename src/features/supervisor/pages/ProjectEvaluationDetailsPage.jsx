import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import {
  AlertCircle,
  ArrowRight,
  Award,
  CalendarDays,
  CheckCircle2,
  Edit3,
  ExternalLink,
  FileText,
  LoaderCircle,
  RefreshCw,
  Send,
  ShieldAlert,
  UserRound,
} from "lucide-react";

import { getApiErrorMessage } from "../../../api/apiError";
import {
  getProjectEvaluationDetails,
  requestProjectEvaluationRevision,
} from "../api/projectEvaluationsApi";
import "../projectEvaluationDetails.css";

const evaluationStatusLabels = {
  draft: "مسودة",
  submitted: "تم إرسال التقييم",
  needs_revision: "يحتاج تعديل",
  revision_needs: "يحتاج تعديل",
  approved: "معتمد",
  rejected: "مرفوض",
};

const projectStatusLabels = {
  assigned: "مُسند",
  in_progress: "قيد التنفيذ",
  submitted: "تم التسليم",
  under_review: "قيد المراجعة",
  completed: "مكتمل",
  rejected: "مرفوض",
};

function formatDateTime(value) {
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
    hour: "numeric",
    minute: "numeric",
  }).format(date);
}

function getScorePercentage(score, maxScore) {
  const numericScore = Number(score);
  const numericMaxScore = Number(maxScore);

  if (
    Number.isNaN(numericScore) ||
    Number.isNaN(numericMaxScore) ||
    numericMaxScore <= 0
  ) {
    return 0;
  }

  return Math.min(Math.max((numericScore / numericMaxScore) * 100, 0), 100);
}

function getStoredUserFromLocalStorage() {
  try {
    const rawUser = localStorage.getItem("jisr_user");

    if (!rawUser) {
      return null;
    }

    return JSON.parse(rawUser);
  } catch {
    return null;
  }
}

function getUserRoleNames(user) {
  if (!Array.isArray(user?.roles)) {
    return [];
  }

  return user.roles
    .map((role) => {
      if (typeof role === "string") {
        return role;
      }

      return role?.name;
    })
    .filter(Boolean);
}

export default function ProjectEvaluationDetailsPage() {
  const { evaluationId } = useParams();

  const [evaluation, setEvaluation] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [revisionDialogOpen, setRevisionDialogOpen] = useState(false);
  const [revisionReason, setRevisionReason] = useState("");
  const [revisionError, setRevisionError] = useState("");
  const [isRequestingRevision, setIsRequestingRevision] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const loadEvaluationDetails = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      setErrorMessage("");

      try {
        const response = await getProjectEvaluationDetails(evaluationId);

        if (!response?.success) {
          setEvaluation(null);
          setErrorMessage(
            response?.message || "تعذر جلب تفاصيل التقييم."
          );
          return;
        }

        setEvaluation(response.data);
      } catch (error) {
        setEvaluation(null);
        setErrorMessage(getApiErrorMessage(error));
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [evaluationId]
  );

  useEffect(() => {
    loadEvaluationDetails();
  }, [loadEvaluationDetails]);

  const summary = useMemo(() => {
    if (!evaluation) {
      return {
        finalGrade: "0.00",
        totalScore: "0.00",
        statusLabel: "غير محدد",
        projectTitle: "غير محدد",
        assignmentId: null,
      };
    }

    return {
      finalGrade: evaluation.final_grade || evaluation.total_score || "0.00",
      totalScore: evaluation.total_score || "0.00",
      statusLabel:
        evaluationStatusLabels[evaluation.status] ||
        evaluation.status ||
        "غير محدد",
      projectTitle:
        evaluation.assignment?.project_template?.title || "غير محدد",
      assignmentId:
        evaluation.project_assignment_id || evaluation.assignment?.id || null,
    };
  }, [evaluation]);

  const currentUser = useMemo(() => {
    return getStoredUserFromLocalStorage();
  }, []);

  const currentUserRoles = useMemo(() => {
    return getUserRoleNames(currentUser);
  }, [currentUser]);

  const isSupervisorLead = currentUserRoles.includes("supervisor_lead");

  const isEvaluationOwner =
    currentUser?.id && evaluation?.supervisor?.id
      ? Number(currentUser.id) === Number(evaluation.supervisor.id)
      : false;

  const canEditEvaluation = ["draft", "needs_revision"].includes(
    evaluation?.status
  );

  const canRequestRevision =
    isSupervisorLead &&
    evaluation?.status === "submitted" &&
    !isEvaluationOwner;

  function openRevisionDialog() {
    setRevisionDialogOpen(true);
    setRevisionReason("");
    setRevisionError("");
    setSuccessMessage("");
  }

  function closeRevisionDialog() {
    if (isRequestingRevision) {
      return;
    }

    setRevisionDialogOpen(false);
    setRevisionReason("");
    setRevisionError("");
  }

  async function handleRequestRevision(event) {
    event.preventDefault();

    const trimmedReason = revisionReason.trim();

    if (trimmedReason.length < 10) {
      setRevisionError("سبب طلب التعديل يجب أن يكون على الأقل 10 أحرف.");
      return;
    }

    setIsRequestingRevision(true);
    setRevisionError("");

    try {
      const response = await requestProjectEvaluationRevision(
        evaluation.id,
        trimmedReason
      );

      if (!response?.success) {
        setRevisionError(
          response?.message || "تعذر إرسال طلب تعديل التقييم."
        );
        return;
      }

      setSuccessMessage(response.message || "تم إرسال طلب التعديل بنجاح.");
      closeRevisionDialog();
      await loadEvaluationDetails(true);
    } catch (error) {
      setRevisionError(getApiErrorMessage(error));
    } finally {
      setIsRequestingRevision(false);
    }
  }

  if (isLoading) {
    return (
      <section className="evaluation-details-state-card">
        <LoaderCircle size={29} className="evaluation-details-spinner" />

        <div>
          <h2>جاري تحميل نتيجة التقييم</h2>
          <p>يتم الآن جلب تفاصيل التقييم ومعايير العلامات.</p>
        </div>
      </section>
    );
  }

  if (errorMessage) {
    return (
      <section className="evaluation-details-state-card is-error">
        <AlertCircle size={29} />

        <div>
          <h2>تعذر تحميل نتيجة التقييم</h2>
          <p>{errorMessage}</p>
        </div>

        <button
          type="button"
          className="evaluation-details-retry-button"
          onClick={() => loadEvaluationDetails()}
        >
          إعادة المحاولة
        </button>
      </section>
    );
  }

  if (!evaluation) {
    return null;
  }

  return (
    <section className="project-evaluation-details-page">
      <div className="evaluation-details-header">
        <div>
          <Link
            to={
              summary.assignmentId
                ? `/supervisor/projects/${summary.assignmentId}`
                : "/supervisor/evaluations"
            }
            className="evaluation-details-back-link"
          >
            <ArrowRight size={18} />
            العودة إلى المشروع
          </Link>

          <span className="evaluation-details-kicker">
            تقييم رقم #{evaluation.id}
          </span>

          <h2>نتيجة تقييم الطالب</h2>

          <p>
            تعرض هذه الصفحة الدرجة النهائية، التعليق العام، وتفاصيل كل
            معيار تقييم مع الأدلة والروابط.
          </p>
        </div>

        <button
          type="button"
          className="evaluation-details-refresh-button"
          onClick={() => loadEvaluationDetails(true)}
          disabled={isRefreshing}
        >
          {isRefreshing ? (
            <LoaderCircle
              size={18}
              className="evaluation-details-spinner"
            />
          ) : (
            <RefreshCw size={18} />
          )}

          تحديث
        </button>
      </div>

      {successMessage && (
        <div className="evaluation-details-success-message">
          <CheckCircle2 size={18} />
          <span>{successMessage}</span>
        </div>
      )}

      <section className="evaluation-details-hero">
        <div className="evaluation-grade-box">
          <span>الدرجة النهائية</span>
          <strong>{summary.finalGrade}</strong>
          <small>من 100</small>
        </div>

        <div className="evaluation-hero-info">
          <div className="evaluation-status-row">
            <span className="evaluation-status-badge">
              {summary.statusLabel}
            </span>

            <span className="evaluation-date-badge">
              <CalendarDays size={16} />
              {formatDateTime(evaluation.evaluated_at)}
            </span>
          </div>

          <h3>{summary.projectTitle}</h3>

          <p>{evaluation.general_comment || "لا يوجد تعليق عام."}</p>
        </div>
      </section>

      <section className="evaluation-summary-grid">
        <article>
          <Award size={21} />
          <span>مجموع العلامة</span>
          <strong>{summary.totalScore}</strong>
        </article>

        <article>
          <FileText size={21} />
          <span>عدد المعايير</span>
          <strong>
            {evaluation.summary_metrics?.criteria_count ||
              evaluation.items?.length ||
              0}
          </strong>
        </article>

        <article>
          <CheckCircle2 size={21} />
          <span>مجموع الأوزان</span>
          <strong>{evaluation.summary_metrics?.total_weight || 100}%</strong>
        </article>

        <article>
          <UserRound size={21} />
          <span>المشرف</span>
          <strong>{evaluation.supervisor?.name || "غير محدد"}</strong>
        </article>
      </section>

      {(canEditEvaluation || canRequestRevision) && (
        <section className="evaluation-details-actions-card">
          {canEditEvaluation && (
            <Link
              to={`/supervisor/evaluations/${evaluation.id}/edit`}
              className="evaluation-details-edit-link"
            >
              <Edit3 size={17} />
              تعديل التقييم
            </Link>
          )}

          {canRequestRevision && (
            <button
              type="button"
              className="evaluation-details-revision-button"
              onClick={openRevisionDialog}
            >
              <ShieldAlert size={17} />
              طلب تعديل التقييم
            </button>
          )}
        </section>
      )}

      <section className="evaluation-project-card">
        <div>
          <span>بيانات المشروع</span>
          <h3>{summary.projectTitle}</h3>
        </div>

        <div className="evaluation-project-meta">
          <span>
            رقم التكليف: #{evaluation.assignment?.id || summary.assignmentId}
          </span>

          <span>
            حالة المشروع:{" "}
            {projectStatusLabels[evaluation.assignment?.status] ||
              evaluation.assignment?.status ||
              "غير محددة"}
          </span>

          <span>
            نسبة الإنجاز: {evaluation.assignment?.progress_percentage || 0}%
          </span>
        </div>
      </section>

      <section className="evaluation-items-section">
        <div className="evaluation-items-heading">
          <div>
            <span>تفاصيل المعايير</span>
            <h3>بنود التقييم</h3>
          </div>

          <strong>{evaluation.items?.length || 0} معيار</strong>
        </div>

        <div className="evaluation-items-list">
          {(evaluation.items || []).map((item) => {
            const percentage = getScorePercentage(
              item.score,
              item.criteria?.max_score
            );

            return (
              <article className="evaluation-item-card" key={item.id}>
                <div className="evaluation-item-header">
                  <div>
                    <span>معيار رقم #{item.criteria?.id || item.id}</span>

                    <h4>{item.criteria?.name || "معيار غير محدد"}</h4>

                    <p>
                      {item.criteria?.description ||
                        "لا يوجد وصف لهذا المعيار."}
                    </p>
                  </div>

                  <div className="evaluation-item-score">
                    <strong>
                      {item.score} / {item.criteria?.max_score || 5}
                    </strong>

                    <small>وزن {item.criteria?.weight || 0}%</small>
                  </div>
                </div>

                <div className="evaluation-score-track">
                  <span style={{ width: `${percentage}%` }} />
                </div>

                <div className="evaluation-item-content-grid">
                  <div>
                    <span>تعليق المشرف</span>
                    <p>{item.comment || "لا يوجد تعليق."}</p>
                  </div>

                  <div>
                    <span>الدليل النصي</span>
                    <p>{item.evidence || "لا يوجد دليل نصي."}</p>
                  </div>
                </div>

                {Array.isArray(item.evidence_urls) &&
                  item.evidence_urls.length > 0 && (
                    <div className="evaluation-links-box">
                      <span>روابط الأدلة</span>

                      <div>
                        {item.evidence_urls.map((url) => (
                          <a
                            key={url}
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <ExternalLink size={15} />
                            فتح الرابط
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                {item.criteria?.scoring_anchors && (
                  <div className="evaluation-anchors-box">
                    <span>سلم التقييم</span>

                    <div className="evaluation-anchors-list">
                      {Object.entries(item.criteria.scoring_anchors).map(
                        ([score, description]) => (
                          <p key={score}>
                            <strong>{score}</strong>
                            {description}
                          </p>
                        )
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {revisionDialogOpen && (
        <div className="evaluation-revision-dialog-overlay">
          <section
            className="evaluation-revision-dialog-card"
            role="dialog"
            aria-modal="true"
          >
            <div className="evaluation-revision-dialog-header">
              <div>
                <span>طلب تعديل التقييم</span>

                <h3>إرسال طلب تعديل إلى المشرف الأصلي</h3>

                <p>
                  اكتب سببًا واضحًا لطلب التعديل. عند نجاح العملية
                  سيحوّل الباكند حالة التقييم إلى يحتاج تعديل.
                </p>
              </div>

              <button
                type="button"
                className="evaluation-revision-dialog-close"
                onClick={closeRevisionDialog}
                disabled={isRequestingRevision}
              >
                إلغاء
              </button>
            </div>

            {revisionError && (
              <div className="evaluation-revision-dialog-error">
                <AlertCircle size={18} />
                <span>{revisionError}</span>
              </div>
            )}

            <form
              className="evaluation-revision-dialog-form"
              onSubmit={handleRequestRevision}
            >
              <label>
                <span>سبب طلب التعديل *</span>

                <textarea
                  value={revisionReason}
                  onChange={(event) =>
                    setRevisionReason(event.target.value)
                  }
                  rows="5"
                  placeholder="مثال: الدرجة المعطاة لمعيار جودة التنفيذ تحتاج مراجعة وتصحيح."
                  disabled={isRequestingRevision}
                />
              </label>

              <div className="evaluation-revision-dialog-actions">
                <button
                  type="button"
                  className="evaluation-revision-cancel-button"
                  onClick={closeRevisionDialog}
                  disabled={isRequestingRevision}
                >
                  إلغاء
                </button>

                <button
                  type="submit"
                  className="evaluation-revision-submit-button"
                  disabled={isRequestingRevision}
                >
                  {isRequestingRevision ? (
                    <LoaderCircle
                      size={18}
                      className="evaluation-details-spinner"
                    />
                  ) : (
                    <Send size={18} />
                  )}

                  {isRequestingRevision
                    ? "جاري الإرسال..."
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