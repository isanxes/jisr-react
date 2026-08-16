import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  LoaderCircle,
  RefreshCw,
  Save,
  Send,
} from "lucide-react";

import { getApiErrorMessage } from "../../../api/apiError";
import {
  getProjectEvaluationDetails,
  resubmitProjectEvaluation,
  updateProjectEvaluation,
} from "../api/projectEvaluationsApi";
import "../projectEvaluationEdit.css";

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

function getEvaluationStatusLabel(status) {
  const labels = {
    draft: "مسودة",
    submitted: "مرسل",
    needs_revision: "يحتاج تعديل",
    approved: "معتمد",
  };

  return labels[status] || status || "غير محدد";
}

function normalizeItems(items) {
  if (!Array.isArray(items)) {
    return [];
  }

  return items.map((item) => ({
    id: item.id,
    criteriaName:
      item.criteria?.name || item.criteria?.title || "معيار غير محدد",
    maxScore: item.criteria?.max_score || item.criteria?.maxScore || "",
    weight: item.criteria?.weight || "",
    score: item.score || "",
    comment: item.comment || "",
    evidence: item.evidence || "",
  }));
}

export default function ProjectEvaluationEditPage() {
  const { evaluationId } = useParams();
  const navigate = useNavigate();

  const [evaluation, setEvaluation] = useState(null);
  const [generalComment, setGeneralComment] = useState("");
  const [items, setItems] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isResubmitting, setIsResubmitting] = useState(false);

  const [errorMessage, setErrorMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [resubmitDialogOpen, setResubmitDialogOpen] = useState(false);
  const [resolutionNote, setResolutionNote] = useState("");
  const [resubmitError, setResubmitError] = useState("");

  const loadEvaluation = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      setErrorMessage("");
      setFormError("");
      setSuccessMessage("");

      try {
        const response = await getProjectEvaluationDetails(evaluationId);

        if (!response?.success) {
          setEvaluation(null);
          setItems([]);
          setErrorMessage(
            response?.message || "تعذر جلب بيانات التقييم."
          );
          return;
        }

        const nextEvaluation = response.data;

        setEvaluation(nextEvaluation);
        setGeneralComment(nextEvaluation?.general_comment || "");
        setItems(normalizeItems(nextEvaluation?.items));
      } catch (error) {
        setEvaluation(null);
        setItems([]);
        setErrorMessage(getApiErrorMessage(error));
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [evaluationId]
  );

  useEffect(() => {
    loadEvaluation();
  }, [loadEvaluation]);

  const canEdit = useMemo(() => {
    return ["draft", "needs_revision"].includes(evaluation?.status);
  }, [evaluation]);

  function updateItemField(itemId, fieldName, value) {
    setItems((currentItems) =>
      currentItems.map((item) =>
        item.id === itemId
          ? {
              ...item,
              [fieldName]: value,
            }
          : item
      )
    );
  }

  function validateForm() {
    if (!canEdit) {
      return "لا يمكن تعديل هذا التقييم في حالته الحالية.";
    }

    if (items.length === 0) {
      return "لا توجد عناصر تقييم يمكن تعديلها.";
    }

    const invalidItem = items.find((item) => {
      const scoreNumber = Number(item.score);
      const maxScoreNumber = Number(item.maxScore);

      if (Number.isNaN(scoreNumber) || scoreNumber < 0) {
        return true;
      }

      if (
        !Number.isNaN(maxScoreNumber) &&
        maxScoreNumber > 0 &&
        scoreNumber > maxScoreNumber
      ) {
        return true;
      }

      return false;
    });

    if (invalidItem) {
      return "تأكد أن جميع الدرجات أرقام صحيحة ولا تتجاوز الحد الأعلى للمعيار.";
    }

    return "";
  }

  async function handleSaveEvaluation(event) {
    event.preventDefault();

    const validationMessage = validateForm();

    if (validationMessage) {
      setFormError(validationMessage);
      return;
    }

    setIsSaving(true);
    setFormError("");
    setSuccessMessage("");

    try {
      const response = await updateProjectEvaluation(evaluationId, {
        generalComment,
        items,
      });

      if (!response?.success) {
        setFormError(response?.message || "تعذر حفظ تعديلات التقييم.");
        return;
      }

      const updatedEvaluation = response.data;

      setEvaluation(updatedEvaluation);
      setGeneralComment(updatedEvaluation?.general_comment || "");
      setItems(normalizeItems(updatedEvaluation?.items));
      setSuccessMessage(response.message || "تم حفظ التقييم بنجاح.");
    } catch (error) {
      setFormError(getApiErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  function openResubmitDialog() {
    setResolutionNote("");
    setResubmitError("");
    setResubmitDialogOpen(true);
  }

  function closeResubmitDialog() {
    if (isResubmitting) {
      return;
    }

    setResolutionNote("");
    setResubmitError("");
    setResubmitDialogOpen(false);
  }

  async function handleResubmit(event) {
    event.preventDefault();

    setIsResubmitting(true);
    setResubmitError("");

    try {
      const response = await resubmitProjectEvaluation(
        evaluationId,
        resolutionNote
      );

      if (!response?.success) {
        setResubmitError(
          response?.message || "تعذر إعادة إرسال التقييم."
        );
        return;
      }

      closeResubmitDialog();
      navigate(`/supervisor/evaluations/${evaluationId}`);
    } catch (error) {
      setResubmitError(getApiErrorMessage(error));
    } finally {
      setIsResubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <section className="evaluation-edit-state-card">
        <LoaderCircle size={29} className="evaluation-edit-spinner" />

        <div>
          <h2>جاري تحميل التقييم</h2>
          <p>يتم الآن جلب عناصر التقييم والتعليقات من الخادم.</p>
        </div>
      </section>
    );
  }

  if (errorMessage) {
    return (
      <section className="evaluation-edit-state-card is-error">
        <AlertCircle size={29} />

        <div>
          <h2>تعذر تحميل التقييم</h2>
          <p>{errorMessage}</p>
        </div>

        <button
          type="button"
          className="evaluation-edit-retry-button"
          onClick={() => loadEvaluation()}
        >
          إعادة المحاولة
        </button>
      </section>
    );
  }

  return (
    <section className="project-evaluation-edit-page">
      <div className="evaluation-edit-header">
        <div>
          <Link
            to={`/supervisor/evaluations/${evaluationId}`}
            className="evaluation-edit-back-link"
          >
            <ArrowRight size={18} />
            العودة إلى نتيجة التقييم
          </Link>

          <span className="evaluation-edit-kicker">
            تقييم رقم #{evaluationId}
          </span>

          <h2>تعديل التقييم</h2>

          <p>
            عدّل التعليق العام وعناصر التقييم فقط. الدرجة الإجمالية
            والنتيجة النهائية يتم حسابهما من الباكند بعد الحفظ.
          </p>
        </div>

        <button
          type="button"
          className="evaluation-edit-refresh-button"
          onClick={() => loadEvaluation(true)}
          disabled={isRefreshing}
        >
          {isRefreshing ? (
            <LoaderCircle size={18} className="evaluation-edit-spinner" />
          ) : (
            <RefreshCw size={18} />
          )}

          تحديث
        </button>
      </div>

      {successMessage && (
        <div className="evaluation-edit-success-message">
          <CheckCircle2 size={18} />
          <span>{successMessage}</span>
        </div>
      )}

      {!canEdit && (
        <div className="evaluation-edit-warning-message">
          <AlertCircle size={18} />
          <span>
            هذا التقييم حالته الآن "{getEvaluationStatusLabel(evaluation?.status)}"،
            لذلك لا يسمح الباكند بتعديله مباشرة.
          </span>
        </div>
      )}

      <section className="evaluation-edit-summary-card">
        <div>
          <span>الطالب</span>
          <strong>{evaluation?.student?.name || "غير محدد"}</strong>
          <small>{evaluation?.student?.email || "لا يوجد بريد"}</small>
        </div>

        <div>
          <span>حالة التقييم</span>
          <strong>{getEvaluationStatusLabel(evaluation?.status)}</strong>
        </div>

        <div>
          <span>الدرجة الحالية</span>
          <strong>
            {evaluation?.final_grade || evaluation?.total_score || "0.00"}
          </strong>
        </div>

        <div>
          <span>آخر تقييم</span>
          <strong>{formatDateTime(evaluation?.evaluated_at)}</strong>
        </div>
      </section>

      {formError && (
        <div className="evaluation-edit-error-message">
          <AlertCircle size={18} />
          <span>{formError}</span>
        </div>
      )}

      <form
        className="evaluation-edit-form"
        onSubmit={handleSaveEvaluation}
      >
        <label className="evaluation-edit-general-comment">
          <span>التعليق العام</span>

          <textarea
            value={generalComment}
            onChange={(event) => setGeneralComment(event.target.value)}
            rows="5"
            disabled={!canEdit || isSaving}
            placeholder="اكتب التعليق العام على أداء الطالب..."
          />
        </label>

        <section className="evaluation-edit-items-section">
          <div className="evaluation-edit-items-heading">
            <div>
              <span>عناصر التقييم</span>
              <h3>تعديل الدرجات والتعليقات</h3>
            </div>

            <strong>{items.length} معيار</strong>
          </div>

          {items.length === 0 ? (
            <div className="evaluation-edit-empty-items">
              لا توجد عناصر تقييم يمكن تعديلها.
            </div>
          ) : (
            <div className="evaluation-edit-items-list">
              {items.map((item, index) => (
                <article className="evaluation-edit-item-card" key={item.id}>
                  <div className="evaluation-edit-item-header">
                    <div>
                      <span>معيار رقم {index + 1}</span>
                      <h4>{item.criteriaName}</h4>
                    </div>

                    <div>
                      <span>الحد الأعلى</span>
                      <strong>{item.maxScore || "غير محدد"}</strong>
                    </div>
                  </div>

                  <div className="evaluation-edit-fields-grid">
                    <label>
                      <span>الدرجة</span>

                      <input
                        type="number"
                        min="0"
                        max={item.maxScore || undefined}
                        step="0.01"
                        value={item.score}
                        onChange={(event) =>
                          updateItemField(
                            item.id,
                            "score",
                            event.target.value
                          )
                        }
                        disabled={!canEdit || isSaving}
                      />
                    </label>

                    <label>
                      <span>وزن المعيار</span>

                      <input
                        type="text"
                        value={item.weight || "غير محدد"}
                        disabled
                      />
                    </label>
                  </div>

                  <label>
                    <span>تعليق المعيار</span>

                    <textarea
                      value={item.comment}
                      onChange={(event) =>
                        updateItemField(
                          item.id,
                          "comment",
                          event.target.value
                        )
                      }
                      rows="3"
                      disabled={!canEdit || isSaving}
                    />
                  </label>

                  <label>
                    <span>الدليل النصي</span>

                    <textarea
                      value={item.evidence}
                      onChange={(event) =>
                        updateItemField(
                          item.id,
                          "evidence",
                          event.target.value
                        )
                      }
                      rows="3"
                      disabled={!canEdit || isSaving}
                    />
                  </label>
                </article>
              ))}
            </div>
          )}
        </section>

        <div className="evaluation-edit-form-actions">
          <button
            type="submit"
            className="evaluation-edit-save-button"
            disabled={!canEdit || isSaving}
          >
            {isSaving ? (
              <LoaderCircle size={18} className="evaluation-edit-spinner" />
            ) : (
              <Save size={18} />
            )}

            {isSaving ? "جاري الحفظ..." : "حفظ التعديلات"}
          </button>

          {evaluation?.status === "needs_revision" && (
            <button
              type="button"
              className="evaluation-edit-resubmit-button"
              onClick={openResubmitDialog}
              disabled={isSaving || isResubmitting}
            >
              <Send size={18} />
              إعادة إرسال التقييم
            </button>
          )}
        </div>
      </form>

      {resubmitDialogOpen && (
        <div className="evaluation-resubmit-dialog-overlay">
          <section
            className="evaluation-resubmit-dialog-card"
            role="dialog"
            aria-modal="true"
          >
            <div className="evaluation-resubmit-dialog-header">
              <div>
                <span>إعادة إرسال التقييم</span>

                <h3>تأكيد إعادة الإرسال</h3>

                <p>
                  بعد إعادة الإرسال ستتحول حالة التقييم إلى مرسل، وسيتم
                  حل طلب التعديل المرتبط به إن وجد.
                </p>
              </div>

              <button
                type="button"
                className="evaluation-resubmit-dialog-close"
                onClick={closeResubmitDialog}
                disabled={isResubmitting}
              >
                إلغاء
              </button>
            </div>

            {resubmitError && (
              <div className="evaluation-resubmit-dialog-error">
                <AlertCircle size={18} />
                <span>{resubmitError}</span>
              </div>
            )}

            <form
              className="evaluation-resubmit-dialog-form"
              onSubmit={handleResubmit}
            >
              <label>
                <span>ملاحظة الحل</span>

                <textarea
                  value={resolutionNote}
                  onChange={(event) =>
                    setResolutionNote(event.target.value)
                  }
                  rows="5"
                  placeholder="مثال: تمت مراجعة المعيار المطلوب وتصحيح التقييم وإعادة إرساله."
                  disabled={isResubmitting}
                />
              </label>

              <div className="evaluation-resubmit-dialog-actions">
                <button
                  type="button"
                  className="evaluation-resubmit-cancel-button"
                  onClick={closeResubmitDialog}
                  disabled={isResubmitting}
                >
                  إلغاء
                </button>

                <button
                  type="submit"
                  className="evaluation-resubmit-submit-button"
                  disabled={isResubmitting}
                >
                  {isResubmitting ? (
                    <LoaderCircle
                      size={18}
                      className="evaluation-edit-spinner"
                    />
                  ) : (
                    <Send size={18} />
                  )}

                  {isResubmitting ? "جاري الإرسال..." : "تأكيد الإرسال"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}