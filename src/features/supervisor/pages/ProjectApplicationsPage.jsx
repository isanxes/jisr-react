import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CircleX,
  Clock3,
  LoaderCircle,
  RefreshCw,
  UserCheck,
  UserRound,
  UserX,
  UsersRound,
} from "lucide-react";

import { getApiErrorMessage } from "../../../api/apiError";
import {
  acceptProjectApplication,
  getProjectTemplateApplications,
  rejectProjectApplication,
} from "../api/projectApplicationsApi";
import "../projectApplications.css";

const applicationStatusConfig = {
  pending: {
    label: "بانتظار المراجعة",
    className: "application-status-pending",
  },
  accepted: {
    label: "مقبول",
    className: "application-status-accepted",
  },
  rejected: {
    label: "مرفوض",
    className: "application-status-rejected",
  },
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

function getInitials(name = "") {
  return name
    .trim()
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

export default function ProjectApplicationsPage() {
  const { assignmentId, templateId } = useParams();

  const [applications, setApplications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const [processingApplicationId, setProcessingApplicationId] =
    useState(null);

  const loadApplications = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      setErrorMessage("");

      try {
        const response = await getProjectTemplateApplications(templateId);

        if (!response?.success) {
          setApplications([]);
          setErrorMessage(
            response?.message || "تعذر جلب طلبات التقديم."
          );
          return;
        }

        setApplications(Array.isArray(response.data) ? response.data : []);
      } catch (error) {
        setApplications([]);
        setErrorMessage(getApiErrorMessage(error));
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [templateId]
  );

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const applicationMetrics = useMemo(() => {
    return {
      total: applications.length,
      pending: applications.filter(
        (application) => application.status === "pending"
      ).length,
      accepted: applications.filter(
        (application) => application.status === "accepted"
      ).length,
      rejected: applications.filter(
        (application) => application.status === "rejected"
      ).length,
    };
  }, [applications]);

  function openConfirmation(application, action) {
    setErrorMessage("");
    setSuccessMessage("");

    setConfirmation({
      application,
      action,
    });
  }

  function closeConfirmation() {
    if (processingApplicationId) {
      return;
    }

    setConfirmation(null);
  }

  async function handleApplicationDecision() {
    if (!confirmation) {
      return;
    }

    const { application, action } = confirmation;

    setProcessingApplicationId(application.application_id);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const response =
        action === "accept"
          ? await acceptProjectApplication(application.application_id)
          : await rejectProjectApplication(application.application_id);

      if (!response?.success) {
        setErrorMessage(
          response?.message || "تعذر تنفيذ القرار على طلب التقديم."
        );
        return;
      }

      const updatedApplication = response.data;

      setApplications((currentApplications) =>
        currentApplications.map((currentApplication) => {
          if (
            currentApplication.application_id !==
            application.application_id
          ) {
            return currentApplication;
          }

          return {
            ...currentApplication,
            ...updatedApplication,
            student:
              updatedApplication.student || currentApplication.student,
          };
        })
      );

      setSuccessMessage(
        response.message ||
          (action === "accept"
            ? "تم قبول الطالب بنجاح."
            : "تم رفض طلب التقديم بنجاح.")
      );

      setConfirmation(null);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setProcessingApplicationId(null);
    }
  }

  if (isLoading) {
    return (
      <section className="applications-state-card">
        <LoaderCircle size={29} className="applications-spinner" />

        <div>
          <h2>جاري تحميل طلبات التقديم</h2>
          <p>يتم الآن جلب الطلاب المتقدمين على المشروع.</p>
        </div>
      </section>
    );
  }

  if (errorMessage && applications.length === 0) {
    return (
      <section className="applications-state-card is-error">
        <AlertCircle size={29} />

        <div>
          <h2>تعذر تحميل طلبات التقديم</h2>
          <p>{errorMessage}</p>
        </div>

        <button
          type="button"
          className="applications-retry-button"
          onClick={() => loadApplications()}
        >
          إعادة المحاولة
        </button>
      </section>
    );
  }

  return (
    <section className="project-applications-page">
      <div className="applications-page-header">
        <div>
          <Link
            to={`/supervisor/projects/${assignmentId}`}
            className="applications-back-link"
          >
            <ArrowRight size={18} />
            العودة إلى تفاصيل المشروع
          </Link>

          <span className="applications-page-kicker">
            مشروع رقم #{assignmentId} · قالب رقم #{templateId}
          </span>

          <h2>طلبات التقديم</h2>

          <p>
            راجع المتقدمين على المشروع، ثم اقبل أو ارفض كل طلب حسب
            احتياج الفريق.
          </p>
        </div>

        <button
          type="button"
          className="applications-refresh-button"
          onClick={() => loadApplications(true)}
          disabled={isRefreshing || Boolean(processingApplicationId)}
        >
          {isRefreshing ? (
            <LoaderCircle size={18} className="applications-spinner" />
          ) : (
            <RefreshCw size={18} />
          )}

          تحديث
        </button>
      </div>

      {successMessage && (
        <p className="applications-success-message">
          <CheckCircle2 size={18} />
          {successMessage}
        </p>
      )}

      {errorMessage && (
        <p className="applications-error-message">
          <AlertCircle size={18} />
          {errorMessage}
        </p>
      )}

      <section className="applications-summary-grid">
        <article>
          <UsersRound size={21} />
          <span>إجمالي الطلبات</span>
          <strong>{applicationMetrics.total}</strong>
        </article>

        <article>
          <Clock3 size={21} />
          <span>بانتظار المراجعة</span>
          <strong>{applicationMetrics.pending}</strong>
        </article>

        <article>
          <CheckCircle2 size={21} />
          <span>طلبات مقبولة</span>
          <strong>{applicationMetrics.accepted}</strong>
        </article>

        <article>
          <CircleX size={21} />
          <span>طلبات مرفوضة</span>
          <strong>{applicationMetrics.rejected}</strong>
        </article>
      </section>

      {applications.length === 0 ? (
        <section className="applications-empty-card">
          <div className="applications-empty-icon">
            <UsersRound size={30} />
          </div>

          <div>
            <h3>لا توجد طلبات تقديم حتى الآن</h3>

            <p>
              عندما يتقدم الطلاب إلى المشروع، ستظهر طلباتهم هنا ليتم
              مراجعتها.
            </p>
          </div>
        </section>
      ) : (
        <section className="applications-list-section">
          <div className="applications-list-heading">
            <div>
              <span>المتقدمون للمشروع</span>
              <h3>قائمة طلبات التقديم</h3>
            </div>

            <strong>{applications.length} طلب</strong>
          </div>

          <div className="applications-list">
            {applications.map((application) => {
              const statusConfig =
                applicationStatusConfig[application.status] || {
                  label: application.status || "غير محددة",
                  className: "application-status-unknown",
                };

              const isPending = application.status === "pending";
              const isProcessing =
                processingApplicationId === application.application_id;

              return (
                <article
                  className="application-card"
                  key={application.application_id}
                >
                  <div className="application-card-top">
                    <div className="application-student-summary">
                      <div className="application-student-avatar">
                        {getInitials(application.student?.name) || "ط"}
                      </div>

                      <div>
                        <span className="application-reference">
                          طلب رقم #{application.application_id}
                        </span>

                        <h4>
                          {application.student?.name || "طالب غير معروف"}
                        </h4>

                        <p>
                          {application.student?.email || "لا يوجد بريد"}
                        </p>
                      </div>
                    </div>

                    <span
                      className={[
                        "application-status-badge",
                        statusConfig.className,
                      ].join(" ")}
                    >
                      {statusConfig.label}
                    </span>
                  </div>

                  <div className="application-info-grid">
                    <div>
                      <CalendarDays size={17} />
                      <span>تاريخ التقديم</span>
                      <strong>{formatDateTime(application.applied_at)}</strong>
                    </div>

                    <div>
                      <Clock3 size={17} />
                      <span>تاريخ المراجعة</span>
                      <strong>
                        {application.reviewed_at
                          ? formatDateTime(application.reviewed_at)
                          : "لم تُراجع بعد"}
                      </strong>
                    </div>
                  </div>

                  {application.message && (
                    <div className="application-message-box">
                      <strong>رسالة الطالب:</strong>
                      <p>{application.message}</p>
                    </div>
                  )}

                  {application.status === "accepted" &&
                    application.project_assignment_id && (
                      <div className="application-accepted-note">
                        تم قبول الطالب وربطه بالمشروع النشط رقم #
                        {application.project_assignment_id}.
                      </div>
                    )}

                  {isPending ? (
                    <div className="application-actions">
                      <button
                        type="button"
                        className="application-accept-button"
                        onClick={() =>
                          openConfirmation(application, "accept")
                        }
                        disabled={Boolean(processingApplicationId)}
                      >
                        <UserCheck size={18} />
                        قبول الطالب
                      </button>

                      <button
                        type="button"
                        className="application-reject-button"
                        onClick={() =>
                          openConfirmation(application, "reject")
                        }
                        disabled={Boolean(processingApplicationId)}
                      >
                        <UserX size={18} />
                        رفض الطلب
                      </button>
                    </div>
                  ) : (
                    <div className="application-card-footer">
                      <span>
                        تم اتخاذ القرار على هذا الطلب ولا يمكن تغييره من
                        هذه الصفحة.
                      </span>

                      {isProcessing && (
                        <LoaderCircle
                          size={17}
                          className="applications-spinner"
                        />
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {confirmation && (
        <div className="application-confirmation-overlay">
          <section
            className="application-confirmation-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="application-confirmation-title"
          >
            <div
              className={[
                "application-confirmation-icon",
                confirmation.action === "accept"
                  ? "is-accept"
                  : "is-reject",
              ].join(" ")}
            >
              {confirmation.action === "accept" ? (
                <UserCheck size={27} />
              ) : (
                <UserX size={27} />
              )}
            </div>

            <h3 id="application-confirmation-title">
              {confirmation.action === "accept"
                ? "تأكيد قبول الطالب"
                : "تأكيد رفض الطلب"}
            </h3>

            <p>
              {confirmation.action === "accept"
                ? `سيتم قبول ${confirmation.application.student?.name || "الطالب"} وإضافته إلى فريق المشروع.`
                : `سيتم رفض طلب ${confirmation.application.student?.name || "الطالب"}.`}
            </p>

            <div className="application-confirmation-actions">
              <button
                type="button"
                className="application-cancel-button"
                onClick={closeConfirmation}
                disabled={Boolean(processingApplicationId)}
              >
                إلغاء
              </button>

              <button
                type="button"
                className={
                  confirmation.action === "accept"
                    ? "application-confirm-accept-button"
                    : "application-confirm-reject-button"
                }
                onClick={handleApplicationDecision}
                disabled={Boolean(processingApplicationId)}
              >
                {processingApplicationId ? (
                  <>
                    <LoaderCircle
                      size={18}
                      className="applications-spinner"
                    />
                    جاري التنفيذ...
                  </>
                ) : confirmation.action === "accept" ? (
                  <>
                    <UserCheck size={18} />
                    تأكيد القبول
                  </>
                ) : (
                  <>
                    <UserX size={18} />
                    تأكيد الرفض
                  </>
                )}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}