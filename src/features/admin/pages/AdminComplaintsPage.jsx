import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  FileText,
  LoaderCircle,
  MessageSquareWarning,
  RefreshCw,
  SearchCheck,
  UserRound,
  XCircle,
} from "lucide-react";

import { getApiErrorMessage } from "../../../api/apiError";
import {
  getAdminComplaints,
  updateAdminComplaint,
} from "../api/adminApi";
import "../adminComplaints.css";

const statusFilterOptions = [
  { value: "", label: "كل الحالات" },
  { value: "pending", label: "بانتظار المراجعة" },
  { value: "under_review", label: "قيد المراجعة" },
  { value: "resolved", label: "محلولة" },
  { value: "rejected", label: "مرفوضة" },
];

const complaintStatusLabels = {
  pending: "بانتظار المراجعة",
  under_review: "قيد المراجعة",
  resolved: "محلولة",
  rejected: "مرفوضة",
};

function getComplaintId(complaint) {
  return (
    complaint?.id ??
    complaint?.complaint_id ??
    complaint?.id_Complaint ??
    complaint?.id_complaint ??
    null
  );
}

function getStatusLabel(status) {
  return complaintStatusLabels[status] || status || "غير محدد";
}

function getComplaintTitle(complaint) {
  return (
    complaint?.title ||
    complaint?.subject ||
    complaint?.complaint_title ||
    `شكوى رقم #${getComplaintId(complaint) || "غير محدد"}`
  );
}

function getComplaintDescription(complaint) {
  return (
    complaint?.description ||
    complaint?.message ||
    complaint?.body ||
    complaint?.content ||
    "لا يوجد وصف متاح لهذه الشكوى."
  );
}

function getComplaintOwner(complaint) {
  return (
    complaint?.user ||
    complaint?.student ||
    complaint?.company ||
    complaint?.complainant ||
    complaint?.submitted_by ||
    null
  );
}

function getOwnerName(complaint) {
  const owner = getComplaintOwner(complaint);

  return (
    owner?.name ||
    owner?.company_name ||
    complaint?.user_name ||
    complaint?.complainant_name ||
    "مستخدم غير محدد"
  );
}

function getOwnerEmail(complaint) {
  const owner = getComplaintOwner(complaint);

  return (
    owner?.email ||
    complaint?.user_email ||
    complaint?.complainant_email ||
    "لا يوجد بريد"
  );
}

function getComplaintTarget(complaint) {
  return (
    complaint?.target ||
    complaint?.complaintable ||
    complaint?.related_entity ||
    complaint?.against ||
    null
  );
}

function getTargetLabel(complaint) {
  const target = getComplaintTarget(complaint);

  return (
    target?.title ||
    target?.name ||
    target?.company_name ||
    complaint?.target_name ||
    complaint?.related_type ||
    complaint?.type ||
    "غير محدد"
  );
}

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

function extractComplaints(response) {
  if (Array.isArray(response?.data?.complaints)) {
    return response.data.complaints;
  }

  if (Array.isArray(response?.data)) {
    return response.data;
  }

  if (Array.isArray(response?.complaints)) {
    return response.complaints;
  }

  return [];
}

function extractPagination(response) {
  return (
    response?.data?.pagination ||
    response?.pagination ||
    response?.meta ||
    null
  );
}

function canMoveUnderReview(status) {
  return status === "pending";
}

function canResolveOrReject(status) {
  return status === "pending" || status === "under_review";
}

export default function AdminComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [pagination, setPagination] = useState(null);

  const [selectedStatus, setSelectedStatus] = useState("");
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [nextStatus, setNextStatus] = useState("");
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [actionError, setActionError] = useState("");
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);

  const loadComplaints = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      setErrorMessage("");
      setSuccessMessage("");

      try {
        const response = await getAdminComplaints({
          status: selectedStatus,
          page,
          perPage: 15,
        });

        if (!response?.status && !response?.success) {
          setComplaints([]);
          setPagination(null);
          setErrorMessage(response?.message || "تعذر جلب الشكاوى.");
          return;
        }

        setComplaints(extractComplaints(response));
        setPagination(extractPagination(response));
      } catch (error) {
        setComplaints([]);
        setPagination(null);
        setErrorMessage(getApiErrorMessage(error));
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [page, selectedStatus]
  );

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const metrics = useMemo(() => {
    const pending = complaints.filter(
      (complaint) => complaint.status === "pending"
    ).length;

    const underReview = complaints.filter(
      (complaint) => complaint.status === "under_review"
    ).length;

    const resolved = complaints.filter(
      (complaint) => complaint.status === "resolved"
    ).length;

    const rejected = complaints.filter(
      (complaint) => complaint.status === "rejected"
    ).length;

    return {
      pending,
      underReview,
      resolved,
      rejected,
      currentPage: pagination?.current_page ?? pagination?.currentPage ?? page,
      lastPage: pagination?.last_page ?? pagination?.lastPage ?? 1,
      total: pagination?.total ?? complaints.length,
    };
  }, [complaints, page, pagination]);

  function openComplaintActionDialog(complaint, status) {
    setSelectedComplaint(complaint);
    setNextStatus(status);
    setResolutionNotes("");
    setActionError("");
    setSuccessMessage("");
  }

  function closeComplaintActionDialog() {
    if (isSubmittingAction) {
      return;
    }

    setSelectedComplaint(null);
    setNextStatus("");
    setResolutionNotes("");
    setActionError("");
  }

  function getActionTitle() {
    if (nextStatus === "under_review") {
      return "تحويل الشكوى إلى قيد المراجعة";
    }

    if (nextStatus === "resolved") {
      return "حل الشكوى";
    }

    if (nextStatus === "rejected") {
      return "رفض الشكوى";
    }

    return "تعديل حالة الشكوى";
  }

  function getActionDescription() {
    if (nextStatus === "under_review") {
      return "سيتم تعليم الشكوى أنها قيد المراجعة من قبل الآدمن.";
    }

    if (nextStatus === "resolved") {
      return "سيتم إغلاق الشكوى كشكوى محلولة. ملاحظات الحل مطلوبة.";
    }

    if (nextStatus === "rejected") {
      return "سيتم إغلاق الشكوى كشكوى مرفوضة. سبب الرفض مطلوب.";
    }

    return "سيتم تحديث حالة الشكوى.";
  }

  async function handleSubmitComplaintAction(event) {
    event.preventDefault();

    const complaintId = getComplaintId(selectedComplaint);
    const requiresNotes =
      nextStatus === "resolved" || nextStatus === "rejected";

    if (!complaintId || !nextStatus) {
      return;
    }

    if (requiresNotes && !resolutionNotes.trim()) {
      setActionError("ملاحظات القرار مطلوبة عند الحل أو الرفض.");
      return;
    }

    setIsSubmittingAction(true);
    setActionError("");

    try {
      const response = await updateAdminComplaint(complaintId, {
        status: nextStatus,
        resolutionNotes,
      });

      if (!response?.status && !response?.success) {
        setActionError(response?.message || "تعذر تحديث حالة الشكوى.");
        return;
      }

      setSuccessMessage(response.message || "تم تحديث حالة الشكوى بنجاح.");
      closeComplaintActionDialog();
      await loadComplaints(true);
    } catch (error) {
      setActionError(getApiErrorMessage(error));
    } finally {
      setIsSubmittingAction(false);
    }
  }

  if (isLoading) {
    return (
      <section className="admin-complaints-state-card">
        <LoaderCircle size={29} className="admin-complaints-spinner" />

        <div>
          <h2>جاري تحميل الشكاوى</h2>
          <p>يتم الآن جلب شكاوى المستخدمين من لوحة الآدمن.</p>
        </div>
      </section>
    );
  }

  if (errorMessage) {
    return (
      <section className="admin-complaints-state-card is-error">
        <AlertCircle size={29} />

        <div>
          <h2>تعذر تحميل الشكاوى</h2>
          <p>{errorMessage}</p>
        </div>

        <button
          type="button"
          className="admin-complaints-retry-button"
          onClick={() => loadComplaints()}
        >
          إعادة المحاولة
        </button>
      </section>
    );
  }

  return (
    <section className="admin-complaints-page">
      <div className="admin-complaints-header">
        <div>
          <span className="admin-complaints-kicker">إدارة الشكاوى</span>

          <h2>شكاوى المستخدمين</h2>

          <p>
            من هنا يستطيع الآدمن متابعة الشكاوى، تحويلها إلى قيد
            المراجعة، ثم حلها أو رفضها مع تسجيل ملاحظات القرار.
          </p>
        </div>

        <button
          type="button"
          className="admin-complaints-refresh-button"
          onClick={() => loadComplaints(true)}
          disabled={isRefreshing}
        >
          {isRefreshing ? (
            <LoaderCircle size={18} className="admin-complaints-spinner" />
          ) : (
            <RefreshCw size={18} />
          )}

          تحديث
        </button>
      </div>

      {successMessage && (
        <div className="admin-complaints-success-message">
          <CheckCircle2 size={18} />
          <span>{successMessage}</span>
        </div>
      )}

      <section className="admin-complaints-toolbar">
        <label>
          <span>فلترة حسب الحالة</span>

          <select
            value={selectedStatus}
            onChange={(event) => {
              setSelectedStatus(event.target.value);
              setPage(1);
            }}
          >
            {statusFilterOptions.map((option) => (
              <option key={option.value || "all-status"} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <div className="admin-complaints-pagination-summary">
          الصفحة {metrics.currentPage} من {metrics.lastPage} · الإجمالي{" "}
          {metrics.total}
        </div>
      </section>

      <section className="admin-complaints-summary-grid">
        <article>
          <MessageSquareWarning size={21} />
          <span>المعروض الآن</span>
          <strong>{complaints.length}</strong>
        </article>

        <article>
          <Clock3 size={21} />
          <span>بانتظار المراجعة</span>
          <strong>{metrics.pending}</strong>
        </article>

        <article>
          <SearchCheck size={21} />
          <span>قيد المراجعة</span>
          <strong>{metrics.underReview}</strong>
        </article>

        <article>
          <CheckCircle2 size={21} />
          <span>محلولة</span>
          <strong>{metrics.resolved}</strong>
        </article>

        <article>
          <XCircle size={21} />
          <span>مرفوضة</span>
          <strong>{metrics.rejected}</strong>
        </article>
      </section>

      {complaints.length === 0 ? (
        <section className="admin-complaints-empty-card">
          <MessageSquareWarning size={34} />

          <div>
            <h3>لا توجد شكاوى ضمن هذا الفلتر</h3>
            <p>غيّر فلتر الحالة أو حدّث الصفحة.</p>
          </div>
        </section>
      ) : (
        <section className="admin-complaints-list-section">
          <div className="admin-complaints-list-heading">
            <div>
              <span>قائمة الشكاوى</span>
              <h3>الشكاوى المطابقة للحالة المحددة</h3>
            </div>

            <strong>{complaints.length} شكوى</strong>
          </div>

          <div className="admin-complaints-list">
            {complaints.map((complaint, index) => {
              const complaintId = getComplaintId(complaint);
              const status = complaint.status || "unknown";

              return (
                <article
                  className="admin-complaint-card"
                  key={complaintId || `${complaint.title}-${index}`}
                >
                  <div className="admin-complaint-top">
                    <div className="admin-complaint-title-area">
                      <div className="admin-complaint-icon">
                        <FileText size={22} />
                      </div>

                      <div>
                        <span>شكوى رقم #{complaintId || "غير محدد"}</span>
                        <h4>{getComplaintTitle(complaint)}</h4>
                        <p>{getComplaintDescription(complaint)}</p>
                      </div>
                    </div>

                    <span className={`admin-complaint-status is-${status}`}>
                      {getStatusLabel(status)}
                    </span>
                  </div>

                  <div className="admin-complaint-info-grid">
                    <div>
                      <UserRound size={17} />
                      <span>مقدم الشكوى</span>
                      <strong>{getOwnerName(complaint)}</strong>
                      <small>{getOwnerEmail(complaint)}</small>
                    </div>

                    <div>
                      <FileText size={17} />
                      <span>الجهة / العنصر المرتبط</span>
                      <strong>{getTargetLabel(complaint)}</strong>
                    </div>

                    <div>
                      <Clock3 size={17} />
                      <span>تاريخ الإنشاء</span>
                      <strong>{formatDateTime(complaint.created_at)}</strong>
                    </div>

                    <div>
                      <CheckCircle2 size={17} />
                      <span>تاريخ الإغلاق</span>
                      <strong>{formatDateTime(complaint.resolved_at)}</strong>
                    </div>
                  </div>

                  {complaint.resolution_notes && (
                    <div className="admin-complaint-resolution-note">
                      <span>ملاحظات القرار</span>
                      <p>{complaint.resolution_notes}</p>
                    </div>
                  )}

                  <div className="admin-complaint-actions">
                    {canMoveUnderReview(status) && (
                      <button
                        type="button"
                        className="admin-complaint-review-button"
                        onClick={() =>
                          openComplaintActionDialog(
                            complaint,
                            "under_review"
                          )
                        }
                      >
                        <SearchCheck size={17} />
                        قيد المراجعة
                      </button>
                    )}

                    {canResolveOrReject(status) && (
                      <>
                        <button
                          type="button"
                          className="admin-complaint-resolve-button"
                          onClick={() =>
                            openComplaintActionDialog(complaint, "resolved")
                          }
                        >
                          <CheckCircle2 size={17} />
                          حل الشكوى
                        </button>

                        <button
                          type="button"
                          className="admin-complaint-reject-button"
                          onClick={() =>
                            openComplaintActionDialog(complaint, "rejected")
                          }
                        >
                          <XCircle size={17} />
                          رفض الشكوى
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {metrics.lastPage > 1 && (
            <div className="admin-complaints-pagination-actions">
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

      {selectedComplaint && (
        <div className="admin-complaint-dialog-overlay">
          <section
            className="admin-complaint-dialog-card"
            role="dialog"
            aria-modal="true"
          >
            <div className="admin-complaint-dialog-header">
              <div>
                <span>{getActionTitle()}</span>
                <h3>{getComplaintTitle(selectedComplaint)}</h3>
                <p>{getActionDescription()}</p>
              </div>

              <button
                type="button"
                className="admin-complaint-dialog-close"
                onClick={closeComplaintActionDialog}
                disabled={isSubmittingAction}
              >
                إلغاء
              </button>
            </div>

            <div className="admin-complaint-dialog-target">
              <span>الشكوى المستهدفة</span>
              <strong>
                #{getComplaintId(selectedComplaint) || "غير محدد"} ·{" "}
                {getOwnerName(selectedComplaint)}
              </strong>
              <small>{getOwnerEmail(selectedComplaint)}</small>
            </div>

            {actionError && (
              <div className="admin-complaint-dialog-error">
                <AlertCircle size={18} />
                <span>{actionError}</span>
              </div>
            )}

            <form
              className="admin-complaint-dialog-form"
              onSubmit={handleSubmitComplaintAction}
            >
              {(nextStatus === "resolved" || nextStatus === "rejected") && (
                <label>
                  <span>
                    {nextStatus === "resolved"
                      ? "ملاحظات الحل *"
                      : "سبب الرفض *"}
                  </span>

                  <textarea
                    value={resolutionNotes}
                    onChange={(event) =>
                      setResolutionNotes(event.target.value)
                    }
                    placeholder={
                      nextStatus === "resolved"
                        ? "اكتب كيف تم حل الشكوى..."
                        : "اكتب سبب رفض الشكوى..."
                    }
                    rows={5}
                    disabled={isSubmittingAction}
                    required
                  />
                </label>
              )}

              <div className="admin-complaint-dialog-actions">
                <button
                  type="button"
                  className="admin-complaint-cancel-button"
                  onClick={closeComplaintActionDialog}
                  disabled={isSubmittingAction}
                >
                  إلغاء
                </button>

                <button
                  type="submit"
                  className={`admin-complaint-confirm-button is-${nextStatus}`}
                  disabled={isSubmittingAction}
                >
                  {isSubmittingAction ? (
                    <LoaderCircle
                      size={18}
                      className="admin-complaints-spinner"
                    />
                  ) : nextStatus === "rejected" ? (
                    <XCircle size={18} />
                  ) : (
                    <CheckCircle2 size={18} />
                  )}

                  {isSubmittingAction ? "جاري التنفيذ..." : "تأكيد"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}