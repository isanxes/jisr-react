import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  AlertCircle,
  CalendarDays,
  Eye,
  FileCheck2,
  LoaderCircle,
  RefreshCw,
  ShieldAlert,
  UserRound,
} from "lucide-react";

import { getApiErrorMessage } from "../../../api/apiError";
import {
  getLeadProjectEvaluations,
  requestProjectEvaluationRevision,
} from "../api/projectEvaluationsApi";
import "../leadProjectEvaluations.css";

const evaluationStatusLabels = {
  draft: "مسودة",
  submitted: "تم الإرسال",
  needs_revision: "يحتاج تعديل",
  approved: "معتمد",
};

const statusOptions = [
  { value: "submitted", label: "تم الإرسال" },
  { value: "needs_revision", label: "يحتاج تعديل" },
  { value: "approved", label: "معتمد" },
  { value: "draft", label: "مسودة" },
];

function formatDateTime(value) {
  if (!value) return "غير محدد";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "غير محدد";

  return new Intl.DateTimeFormat("ar-SY", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
  }).format(date);
}

function getStatusLabel(status) {
  return evaluationStatusLabels[status] || status || "غير محدد";
}

export default function LeadProjectEvaluationsPage() {
  const [evaluations, setEvaluations] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState("submitted");
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [selectedEvaluation, setSelectedEvaluation] = useState(null);
  const [revisionReason, setRevisionReason] = useState("");
  const [revisionError, setRevisionError] = useState("");
  const [isSubmittingRevision, setIsSubmittingRevision] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const loadEvaluations = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      setErrorMessage("");
      setSuccessMessage("");

      try {
        const response = await getLeadProjectEvaluations({
          status: selectedStatus,
          scope: "specialization",
          page,
          perPage: 15,
        });

        if (!response?.success) {
          setEvaluations([]);
          setPagination(null);
          setErrorMessage(
            response?.message || "تعذر جلب تقييمات الاختصاص."
          );
          return;
        }

        setEvaluations(
          Array.isArray(response.data?.evaluations)
            ? response.data.evaluations
            : []
        );

        setPagination(response.data?.pagination || null);
      } catch (error) {
        setEvaluations([]);
        setPagination(null);
        setErrorMessage(getApiErrorMessage(error));
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [selectedStatus, page]
  );

  useEffect(() => {
    loadEvaluations();
  }, [loadEvaluations]);

  const metrics = useMemo(() => {
    return {
      currentPage: pagination?.current_page ?? page,
      lastPage: pagination?.last_page ?? 1,
      total: pagination?.total ?? evaluations.length,
    };
  }, [evaluations.length, page, pagination]);

  function openRevisionDialog(evaluation) {
    setSelectedEvaluation(evaluation);
    setRevisionReason("");
    setRevisionError("");
    setSuccessMessage("");
  }

  function closeRevisionDialog() {
    if (isSubmittingRevision) return;

    setSelectedEvaluation(null);
    setRevisionReason("");
    setRevisionError("");
  }

  async function handleSubmitRevision(event) {
    event.preventDefault();

    if (!selectedEvaluation) return;

    const trimmedReason = revisionReason.trim();

    if (trimmedReason.length < 10) {
      setRevisionError("سبب طلب التعديل يجب أن يكون على الأقل 10 أحرف.");
      return;
    }

    setIsSubmittingRevision(true);
    setRevisionError("");

    try {
      const response = await requestProjectEvaluationRevision(
        selectedEvaluation.id,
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
      await loadEvaluations(true);
    } catch (error) {
      setRevisionError(getApiErrorMessage(error));
    } finally {
      setIsSubmittingRevision(false);
    }
  }

  if (isLoading) {
    return (
      <section className="lead-evaluations-state-card">
        <LoaderCircle size={29} className="lead-evaluations-spinner" />

        <div>
          <h2>جاري تحميل تقييمات الاختصاص</h2>
          <p>يتم الآن جلب التقييمات الخاصة باختصاص المشرف الرئيسي.</p>
        </div>
      </section>
    );
  }

  if (errorMessage) {
    return (
      <section className="lead-evaluations-state-card is-error">
        <AlertCircle size={29} />

        <div>
          <h2>تعذر تحميل تقييمات الاختصاص</h2>
          <p>{errorMessage}</p>
        </div>

        <button
          type="button"
          className="lead-evaluations-retry-button"
          onClick={() => loadEvaluations()}
        >
          إعادة المحاولة
        </button>
      </section>
    );
  }

  return (
    <section className="lead-project-evaluations-page">
      <div className="lead-evaluations-header">
        <div>
          <span className="lead-evaluations-kicker">
            مراجعة تقييمات الاختصاص
          </span>

          <h2>تقييمات المشرف الرئيسي</h2>

          <p>
            هذه القائمة هي المصدر الصحيح لاختيار التقييم وطلب تعديله.
            لا تعتمد الواجهة هنا على أي ID ثابت.
          </p>
        </div>

        <button
          type="button"
          className="lead-evaluations-refresh-button"
          onClick={() => loadEvaluations(true)}
          disabled={isRefreshing}
        >
          {isRefreshing ? (
            <LoaderCircle
              size={18}
              className="lead-evaluations-spinner"
            />
          ) : (
            <RefreshCw size={18} />
          )}

          تحديث
        </button>
      </div>

      {successMessage && (
        <div className="lead-evaluations-success-message">
          <FileCheck2 size={18} />
          <span>{successMessage}</span>
        </div>
      )}

      <section className="lead-evaluations-toolbar">
        <label>
          <span>فلترة حسب الحالة</span>

          <select
            value={selectedStatus}
            onChange={(event) => {
              setSelectedStatus(event.target.value);
              setPage(1);
            }}
          >
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <div className="lead-evaluations-pagination-summary">
          الصفحة {metrics.currentPage} من {metrics.lastPage} · الإجمالي{" "}
          {metrics.total}
        </div>
      </section>

      {evaluations.length === 0 ? (
        <section className="lead-evaluations-empty-card">
          <FileCheck2 size={31} />

          <div>
            <h3>لا توجد تقييمات بهذه الحالة</h3>
            <p>عند وجود تقييمات ضمن اختصاصك ستظهر هنا.</p>
          </div>
        </section>
      ) : (
        <section className="lead-evaluations-list-section">
          <div className="lead-evaluations-list-heading">
            <div>
              <span>قائمة التقييمات</span>
              <h3>التقييمات المطابقة للفلتر</h3>
            </div>

            <strong>{evaluations.length} تقييم</strong>
          </div>

          <div className="lead-evaluations-list">
            {evaluations.map((evaluation) => (
              <article className="lead-evaluation-card" key={evaluation.id}>
                <div className="lead-evaluation-card-top">
                  <div className="lead-evaluation-person">
                    <div className="lead-evaluation-avatar">
                      <UserRound size={21} />
                    </div>

                    <div>
                      <span>تقييم رقم #{evaluation.id}</span>
                      <h4>{evaluation.student?.name || "طالب غير معروف"}</h4>
                      <p>{evaluation.student?.email || "لا يوجد بريد"}</p>
                    </div>
                  </div>

                  <span className="lead-evaluation-status-badge">
                    {getStatusLabel(evaluation.status)}
                  </span>
                </div>

                <div className="lead-evaluation-info-grid">
                  <div>
                    <span>المشروع</span>
                    <strong>
                      {evaluation.assignment?.project_template?.title ||
                        "غير محدد"}
                    </strong>
                  </div>

                  <div>
                    <span>المشرف الأصلي</span>
                    <strong>
                      {evaluation.supervisor?.name || "غير محدد"}
                    </strong>
                  </div>

                  <div>
                    <span>الدرجة</span>
                    <strong>
                      {evaluation.final_grade ||
                        evaluation.total_score ||
                        "0.00"}
                    </strong>
                  </div>

                  <div>
                    <CalendarDays size={16} />
                    <span>تاريخ التقييم</span>
                    <strong>{formatDateTime(evaluation.evaluated_at)}</strong>
                  </div>
                </div>

                {evaluation.has_pending_revision_request && (
                  <div className="lead-evaluation-pending-revision">
                    يوجد طلب تعديل قيد الانتظار لهذا التقييم.
                  </div>
                )}

                <div className="lead-evaluation-card-actions">
                  <Link
                    to={`/supervisor/evaluations/${evaluation.id}`}
                    className="lead-evaluation-details-link"
                  >
                    <Eye size={17} />
                    عرض التفاصيل
                  </Link>

                  {evaluation.actions?.can_request_revision && (
                    <button
                      type="button"
                      className="lead-evaluation-revision-button"
                      onClick={() => openRevisionDialog(evaluation)}
                      disabled={evaluation.has_pending_revision_request}
                    >
                      <ShieldAlert size={17} />
                      طلب تعديل
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>

          {metrics.lastPage > 1 && (
            <div className="lead-evaluations-pagination-actions">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(current - 1, 1))}
                disabled={metrics.currentPage <= 1}
              >
                السابق
              </button>

              <button
                type="button"
                onClick={() =>
                  setPage((current) =>
                    Math.min(current + 1, metrics.lastPage)
                  )
                }
                disabled={metrics.currentPage >= metrics.lastPage}
              >
                التالي
              </button>
            </div>
          )}
        </section>
      )}

      {selectedEvaluation && (
        <div className="lead-revision-dialog-overlay">
          <section
            className="lead-revision-dialog-card"
            role="dialog"
            aria-modal="true"
          >
            <div className="lead-revision-dialog-header">
              <div>
                <span>طلب تعديل التقييم</span>
                <h3>تقييم رقم #{selectedEvaluation.id}</h3>
                <p>
                  اكتب سبب التعديل بوضوح. عند نجاح العملية سيقوم
                  الباكند بتغيير حالة التقييم إلى يحتاج تعديل.
                </p>
              </div>

              <button
                type="button"
                className="lead-revision-dialog-close"
                onClick={closeRevisionDialog}
                disabled={isSubmittingRevision}
              >
                إلغاء
              </button>
            </div>

            {revisionError && (
              <div className="lead-revision-dialog-error">
                <AlertCircle size={18} />
                <span>{revisionError}</span>
              </div>
            )}

            <form
              className="lead-revision-dialog-form"
              onSubmit={handleSubmitRevision}
            >
              <label>
                <span>سبب طلب التعديل *</span>

                <textarea
                  value={revisionReason}
                  onChange={(event) =>
                    setRevisionReason(event.target.value)
                  }
                  rows="5"
                  disabled={isSubmittingRevision}
                  placeholder="مثال: الدرجة المعطاة لا تعكس الأدلة الموجودة ويجب مراجعة معيار جودة التنفيذ."
                />
              </label>

              <div className="lead-revision-dialog-actions">
                <button
                  type="button"
                  className="lead-revision-cancel-button"
                  onClick={closeRevisionDialog}
                  disabled={isSubmittingRevision}
                >
                  إلغاء
                </button>

                <button
                  type="submit"
                  className="lead-revision-submit-button"
                  disabled={isSubmittingRevision}
                >
                  {isSubmittingRevision ? (
                    <LoaderCircle
                      size={18}
                      className="lead-evaluations-spinner"
                    />
                  ) : (
                    <ShieldAlert size={18} />
                  )}

                  {isSubmittingRevision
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