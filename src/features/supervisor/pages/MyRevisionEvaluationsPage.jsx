import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  AlertCircle,
  CalendarDays,
  Edit3,
  Eye,
  FileWarning,
  LoaderCircle,
  RefreshCw,
  UserRound,
} from "lucide-react";

import { getApiErrorMessage } from "../../../api/apiError";
import { getMyProjectEvaluations } from "../api/projectEvaluationsApi";
import "../myRevisionEvaluations.css";

const revisionSourceLabels = {
  lead_review: "طلب من المشرف الرئيسي",
  student_appeal: "ناتج عن اعتراض طالب",
};

const evaluationStatusLabels = {
  draft: "مسودة",
  submitted: "تم الإرسال",
  needs_revision: "يحتاج تعديل",
  approved: "معتمد",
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

function getRevisionSourceLabel(source) {
  return revisionSourceLabels[source] || source || "غير محدد";
}

function getEvaluationStatusLabel(status) {
  return evaluationStatusLabels[status] || status || "غير محدد";
}

export default function MyRevisionEvaluationsPage() {
  const [evaluations, setEvaluations] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const loadRevisionEvaluations = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      setErrorMessage("");

      try {
        const response = await getMyProjectEvaluations({
          status: "needs_revision",
          page,
          perPage: 15,
        });

        if (!response?.success) {
          setEvaluations([]);
          setPagination(null);
          setErrorMessage(
            response?.message || "تعذر جلب التقييمات التي تحتاج تعديل."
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
    [page]
  );

  useEffect(() => {
    loadRevisionEvaluations();
  }, [loadRevisionEvaluations]);

  const metrics = useMemo(() => {
    return {
      currentPage: pagination?.current_page ?? page,
      lastPage: pagination?.last_page ?? 1,
      total: pagination?.total ?? evaluations.length,
    };
  }, [evaluations.length, page, pagination]);

  if (isLoading) {
    return (
      <section className="my-revision-state-card">
        <LoaderCircle size={29} className="my-revision-spinner" />

        <div>
          <h2>جاري تحميل التقييمات</h2>
          <p>يتم الآن جلب التقييمات التي تحتاج تعديل من حسابك.</p>
        </div>
      </section>
    );
  }

  if (errorMessage) {
    return (
      <section className="my-revision-state-card is-error">
        <AlertCircle size={29} />

        <div>
          <h2>تعذر تحميل التقييمات</h2>
          <p>{errorMessage}</p>
        </div>

        <button
          type="button"
          className="my-revision-retry-button"
          onClick={() => loadRevisionEvaluations()}
        >
          إعادة المحاولة
        </button>
      </section>
    );
  }

  return (
    <section className="my-revision-evaluations-page">
      <div className="my-revision-header">
        <div>
          <span className="my-revision-kicker">مراجعة مطلوبة</span>

          <h2>تقييمات تحتاج تعديل</h2>

          <p>
            تعرض هذه الصفحة التقييمات التي رجعت لك للتعديل، مع سبب
            التعديل والطالب والمشروع المرتبطين بها.
          </p>
        </div>

        <button
          type="button"
          className="my-revision-refresh-button"
          onClick={() => loadRevisionEvaluations(true)}
          disabled={isRefreshing}
        >
          {isRefreshing ? (
            <LoaderCircle size={18} className="my-revision-spinner" />
          ) : (
            <RefreshCw size={18} />
          )}

          تحديث
        </button>
      </div>

      <section className="my-revision-summary-card">
        <div>
          <span>الإجمالي</span>
          <strong>{metrics.total}</strong>
          <small>تقييم يحتاج متابعة</small>
        </div>

        <div>
          <span>الصفحة الحالية</span>
          <strong>{metrics.currentPage}</strong>
          <small>من {metrics.lastPage}</small>
        </div>

        <div>
          <span>الحالة المعروضة</span>
          <strong>يحتاج تعديل</strong>
          <small>needs_revision</small>
        </div>
      </section>

      {evaluations.length === 0 ? (
        <section className="my-revision-empty-card">
          <FileWarning size={32} />

          <div>
            <h3>لا توجد تقييمات تحتاج تعديل</h3>
            <p>
              عندما يطلب المشرف الرئيسي تعديل تقييم، أو يتم قبول اعتراض
              طالب، سيظهر التقييم هنا.
            </p>
          </div>
        </section>
      ) : (
        <section className="my-revision-list-section">
          <div className="my-revision-list-heading">
            <div>
              <span>قائمة التقييمات</span>
              <h3>التقييمات المطلوب تعديلها</h3>
            </div>

            <strong>{evaluations.length} تقييم</strong>
          </div>

          <div className="my-revision-list">
            {evaluations.map((evaluation) => {
              const latestRevisionRequest =
                evaluation.latest_revision_request || null;

              const canOpenEditPage =
                evaluation.actions?.can_edit ||
                evaluation.actions?.can_resubmit;

              return (
                <article className="my-revision-card" key={evaluation.id}>
                  <div className="my-revision-card-top">
                    <div className="my-revision-student">
                      <div className="my-revision-avatar">
                        <UserRound size={21} />
                      </div>

                      <div>
                        <span>تقييم رقم #{evaluation.id}</span>
                        <h4>{evaluation.student?.name || "طالب غير معروف"}</h4>
                        <p>{evaluation.student?.email || "لا يوجد بريد"}</p>
                      </div>
                    </div>

                    <span className="my-revision-status-badge">
                      {getEvaluationStatusLabel(evaluation.status)}
                    </span>
                  </div>

                  <div className="my-revision-info-grid">
                    <div>
                      <span>المشروع</span>
                      <strong>
                        {evaluation.assignment?.project_template?.title ||
                          "غير محدد"}
                      </strong>
                    </div>

                    <div>
                      <span>الدرجة الحالية</span>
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

                    <div>
                      <span>مصدر التعديل</span>
                      <strong>
                        {getRevisionSourceLabel(latestRevisionRequest?.source)}
                      </strong>
                    </div>
                  </div>

                  <div className="my-revision-reason-box">
                    <span>سبب طلب التعديل</span>

                    <p>
                      {latestRevisionRequest?.reason ||
                        "لم يصل سبب التعديل من الخادم."}
                    </p>

                    <small>
                      الحالة:{" "}
                      {latestRevisionRequest?.status || "غير محددة"} · بتاريخ{" "}
                      {formatDateTime(latestRevisionRequest?.created_at)}
                    </small>
                  </div>

                  <div className="my-revision-actions">
                    <Link
                      to={`/supervisor/evaluations/${evaluation.id}`}
                      className="my-revision-details-link"
                    >
                      <Eye size={17} />
                      عرض التفاصيل
                    </Link>

                    {canOpenEditPage && (
                      <Link
                        to={`/supervisor/evaluations/${evaluation.id}/edit`}
                        className="my-revision-edit-link"
                      >
                        <Edit3 size={17} />
                        تعديل وإعادة إرسال
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {metrics.lastPage > 1 && (
            <div className="my-revision-pagination-actions">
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
    </section>
  );
}