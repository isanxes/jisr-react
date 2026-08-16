import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileWarning,
  LoaderCircle,
  RefreshCw,
  Send,
  XCircle,
} from "lucide-react";

import { getApiErrorMessage } from "../../../api/apiError";
import {
  getEvaluationAppealDetails,
  reviewEvaluationAppeal,
} from "../api/evaluationAppealsApi";
import "../evaluationAppealDetails.css";

const appealStatusLabels = {
  pending: "بانتظار المراجعة",
  accepted: "مقبول",
  rejected: "مرفوض",
  cancelled: "ملغى",
};

const evaluationStatusLabels = {
  draft: "مسودة",
  submitted: "مرسل",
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

function getAppealStatusLabel(status) {
  return appealStatusLabels[status] || status || "غير محدد";
}

function getEvaluationStatusLabel(status) {
  return evaluationStatusLabels[status] || status || "غير محدد";
}

function getStatusClassName(prefix, status) {
  return `${prefix}-${String(status || "unknown").replaceAll("_", "-")}`;
}

function getSnapshotEvaluation(snapshot) {
  return snapshot?.evaluation || snapshot || null;
}

function getSnapshotItems(snapshot) {
  if (Array.isArray(snapshot?.items)) {
    return snapshot.items;
  }

  if (Array.isArray(snapshot?.evaluation?.items)) {
    return snapshot.evaluation.items;
  }

  return [];
}

function getEvaluationItems(evaluation) {
  if (Array.isArray(evaluation?.items)) {
    return evaluation.items;
  }

  return [];
}

function getGradeText(evaluation) {
  return (
    evaluation?.final_grade ||
    evaluation?.total_score ||
    evaluation?.grade_final ||
    evaluation?.score_total ||
    "غير محددة"
  );
}

function EvaluationSummaryCard({ title, evaluation, items, capturedAt }) {
  return (
    <article className="appeal-evaluation-card">
      <div className="appeal-evaluation-card-header">
        <div>
          <span>{title}</span>

          <h3>
            الدرجة: <strong>{getGradeText(evaluation)}</strong>
          </h3>

          <p>
            الحالة:{" "}
            <strong>{getEvaluationStatusLabel(evaluation?.status)}</strong>
          </p>
        </div>

        {capturedAt && (
          <div className="appeal-evaluation-captured-at">
            <span>تاريخ الالتقاط</span>
            <strong>{formatDateTime(capturedAt)}</strong>
          </div>
        )}
      </div>

      <div className="appeal-evaluation-comment-box">
        <span>التعليق العام</span>
        <p>{evaluation?.general_comment || "لا يوجد تعليق عام."}</p>
      </div>

      {items.length === 0 ? (
        <div className="appeal-evaluation-empty-items">
          لا توجد عناصر تقييم لعرضها.
        </div>
      ) : (
        <div className="appeal-evaluation-items-list">
          {items.map((item) => (
            <div className="appeal-evaluation-item" key={item.id}>
              <div>
                <span>
                  {item.criteria?.name ||
                    item.criteria?.title ||
                    "معيار غير محدد"}
                </span>

                <strong>
                  {item.score || "0.00"} /{" "}
                  {item.criteria?.max_score || "غير محدد"}
                </strong>
              </div>

              <p>
                <strong>تعليق المعيار:</strong>{" "}
                {item.comment || "لا يوجد تعليق."}
              </p>

              <p>
                <strong>الدليل:</strong>{" "}
                {item.evidence || "لا يوجد دليل نصي."}
              </p>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

export default function EvaluationAppealDetailsPage() {
  const { appealId } = useParams();
  const navigate = useNavigate();

  const [appeal, setAppeal] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [reviewDialogType, setReviewDialogType] = useState("");
  const [reviewNotes, setReviewNotes] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const loadAppealDetails = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      setErrorMessage("");
      setSuccessMessage("");

      try {
        const response = await getEvaluationAppealDetails(appealId);

        if (!response?.success) {
          setAppeal(null);
          setErrorMessage(
            response?.message || "تعذر جلب تفاصيل الاعتراض."
          );
          return;
        }

        setAppeal(response.data || null);
      } catch (error) {
        setAppeal(null);
        setErrorMessage(getApiErrorMessage(error));
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [appealId]
  );

  useEffect(() => {
    loadAppealDetails();
  }, [loadAppealDetails]);

  const snapshotData = useMemo(() => {
    const snapshot = appeal?.evaluation_snapshot;
    const evaluation = getSnapshotEvaluation(snapshot);

    return {
      capturedAt: snapshot?.captured_at || null,
      evaluation,
      items: getSnapshotItems(snapshot),
    };
  }, [appeal]);

  const currentEvaluationData = useMemo(() => {
    const evaluation = appeal?.current_evaluation || appeal?.evaluation;

    return {
      evaluation,
      items: getEvaluationItems(evaluation),
    };
  }, [appeal]);

  function openReviewDialog(type) {
    setReviewDialogType(type);
    setReviewNotes("");
    setReviewError("");
    setSuccessMessage("");
  }

  function closeReviewDialog() {
    if (isSubmittingReview) {
      return;
    }

    setReviewDialogType("");
    setReviewNotes("");
    setReviewError("");
  }

  async function handleSubmitReview(event) {
    event.preventDefault();

    const trimmedNotes = reviewNotes.trim();

    if (trimmedNotes.length < 10) {
      setReviewError("ملاحظات المراجعة يجب أن تكون على الأقل 10 أحرف.");
      return;
    }

    setIsSubmittingReview(true);
    setReviewError("");

    try {
      const response = await reviewEvaluationAppeal(
        appealId,
        reviewDialogType,
        trimmedNotes
      );

      if (!response?.success) {
        setReviewError(
          response?.message || "تعذر إرسال قرار مراجعة الاعتراض."
        );
        return;
      }

      setSuccessMessage(response.message || "تمت مراجعة الاعتراض بنجاح.");
      closeReviewDialog();
      await loadAppealDetails(true);
    } catch (error) {
      setReviewError(getApiErrorMessage(error));
    } finally {
      setIsSubmittingReview(false);
    }
  }

  if (isLoading) {
    return (
      <section className="appeal-details-state-card">
        <LoaderCircle size={29} className="appeal-details-spinner" />

        <div>
          <h2>جاري تحميل تفاصيل الاعتراض</h2>
          <p>يتم الآن جلب بيانات الاعتراض والتقييمات المرتبطة به.</p>
        </div>
      </section>
    );
  }

  if (errorMessage) {
    return (
      <section className="appeal-details-state-card is-error">
        <AlertCircle size={29} />

        <div>
          <h2>تعذر تحميل تفاصيل الاعتراض</h2>
          <p>{errorMessage}</p>
        </div>

        <button
          type="button"
          className="appeal-details-retry-button"
          onClick={() => loadAppealDetails()}
        >
          إعادة المحاولة
        </button>
      </section>
    );
  }

  if (!appeal) {
    return (
      <section className="appeal-details-state-card">
        <FileWarning size={29} />

        <div>
          <h2>الاعتراض غير موجود</h2>
          <p>لم يتم العثور على بيانات لهذا الاعتراض.</p>
        </div>
      </section>
    );
  }

  const canReview = appeal.status === "pending";

  return (
    <section className="evaluation-appeal-details-page">
      <div className="appeal-details-header">
        <div>
          <Link
            to="/supervisor/evaluation-appeals"
            className="appeal-details-back-link"
          >
            <ArrowRight size={18} />
            العودة إلى قائمة الاعتراضات
          </Link>

          <span className="appeal-details-kicker">
            اعتراض رقم #{appeal.id}
          </span>

          <h2>تفاصيل اعتراض التقييم</h2>

          <p>
            تعرض هذه الصفحة سبب اعتراض الطالب، ونسخة التقييم وقت
            الاعتراض، والتقييم الحالي بعد أي تغييرات لاحقة.
          </p>
        </div>

        <button
          type="button"
          className="appeal-details-refresh-button"
          onClick={() => loadAppealDetails(true)}
          disabled={isRefreshing}
        >
          {isRefreshing ? (
            <LoaderCircle size={18} className="appeal-details-spinner" />
          ) : (
            <RefreshCw size={18} />
          )}

          تحديث
        </button>
      </div>

      {successMessage && (
        <div className="appeal-details-success-message">
          <CheckCircle2 size={18} />
          <span>{successMessage}</span>
        </div>
      )}

      <section className="appeal-details-overview-card">
        <div>
          <span>الطالب</span>
          <h3>{appeal.student?.name || "طالب غير معروف"}</h3>
          <p>{appeal.student?.email || "لا يوجد بريد إلكتروني"}</p>
        </div>

        <div>
          <span>حالة الاعتراض</span>
          <strong
            className={[
              "appeal-details-status-badge",
              getStatusClassName("appeal-status", appeal.status),
            ].join(" ")}
          >
            {getAppealStatusLabel(appeal.status)}
          </strong>
        </div>

        <div>
          <span>تاريخ الاعتراض</span>
          <strong>{formatDateTime(appeal.created_at)}</strong>
        </div>

        <div>
          <span>رقم التقييم</span>
          <strong>#{appeal.project_evaluation_id}</strong>
        </div>
      </section>

      <section className="appeal-details-reason-card">
        <span>سبب اعتراض الطالب</span>
        <p>{appeal.reason || "لا يوجد سبب مكتوب."}</p>
      </section>

      {appeal.review_notes && (
        <section className="appeal-details-review-notes-card">
          <span>ملاحظات المراجعة</span>
          <p>{appeal.review_notes}</p>

          <small>
            تمت المراجعة بتاريخ: {formatDateTime(appeal.reviewed_at)}
          </small>
        </section>
      )}

      <section className="appeal-details-comparison-grid">
        <EvaluationSummaryCard
          title="التقييم وقت تقديم الاعتراض"
          evaluation={snapshotData.evaluation}
          items={snapshotData.items}
          capturedAt={snapshotData.capturedAt}
        />

        <EvaluationSummaryCard
          title="التقييم الحالي"
          evaluation={currentEvaluationData.evaluation}
          items={currentEvaluationData.items}
        />
      </section>

      {canReview ? (
        <section className="appeal-details-actions-card">
          <div>
            <span>قرار المشرف الرئيسي</span>
            <h3>قبول أو رفض الاعتراض</h3>
            <p>
              عند قبول الاعتراض، قد يتم تحويل التقييم إلى يحتاج تعديل
              وإنشاء أو استخدام طلب تعديل مرتبط بالمشرف الأصلي.
            </p>
          </div>

          <div className="appeal-details-actions">
            <button
              type="button"
              className="appeal-details-accept-button"
              onClick={() => openReviewDialog("accepted")}
            >
              <CheckCircle2 size={18} />
              قبول الاعتراض
            </button>

            <button
              type="button"
              className="appeal-details-reject-button"
              onClick={() => openReviewDialog("rejected")}
            >
              <XCircle size={18} />
              رفض الاعتراض
            </button>
          </div>
        </section>
      ) : (
        <section className="appeal-details-closed-card">
          <CheckCircle2 size={20} />
          <span>تمت مراجعة هذا الاعتراض، لذلك لم تعد أزرار القرار متاحة.</span>
        </section>
      )}

      {reviewDialogType && (
        <div className="appeal-review-dialog-overlay">
          <section
            className="appeal-review-dialog-card"
            role="dialog"
            aria-modal="true"
          >
            <div className="appeal-review-dialog-header">
              <div>
                <span>
                  {reviewDialogType === "accepted"
                    ? "قبول الاعتراض"
                    : "رفض الاعتراض"}
                </span>

                <h3>اكتب ملاحظات القرار</h3>

                <p>
                  يجب أن تكون الملاحظات واضحة، لأنها ستُرسل إلى الباكند
                  وتظهر ضمن سجل مراجعة الاعتراض.
                </p>
              </div>

              <button
                type="button"
                className="appeal-review-dialog-close"
                onClick={closeReviewDialog}
                disabled={isSubmittingReview}
              >
                إلغاء
              </button>
            </div>

            {reviewError && (
              <div className="appeal-review-dialog-error">
                <AlertCircle size={18} />
                <span>{reviewError}</span>
              </div>
            )}

            <form
              className="appeal-review-dialog-form"
              onSubmit={handleSubmitReview}
            >
              <label>
                <span>ملاحظات المراجعة *</span>

                <textarea
                  value={reviewNotes}
                  onChange={(event) => setReviewNotes(event.target.value)}
                  rows="5"
                  placeholder={
                    reviewDialogType === "accepted"
                      ? "مثال: الاعتراض صحيح ويحتاج التقييم إلى مراجعة جديدة من المشرف الأصلي."
                      : "مثال: تم رفض الاعتراض لأن الأدلة المذكورة كانت محسوبة ضمن التقييم الأصلي."
                  }
                  disabled={isSubmittingReview}
                />
              </label>

              <div className="appeal-review-dialog-actions">
                <button
                  type="button"
                  className="appeal-review-cancel-button"
                  onClick={closeReviewDialog}
                  disabled={isSubmittingReview}
                >
                  إلغاء
                </button>

                <button
                  type="submit"
                  className={[
                    "appeal-review-submit-button",
                    reviewDialogType === "accepted"
                      ? "is-accept"
                      : "is-reject",
                  ].join(" ")}
                  disabled={isSubmittingReview}
                >
                  {isSubmittingReview ? (
                    <LoaderCircle
                      size={18}
                      className="appeal-details-spinner"
                    />
                  ) : (
                    <Send size={18} />
                  )}

                  {isSubmittingReview ? "جاري الإرسال..." : "تأكيد القرار"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}