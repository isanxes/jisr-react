import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Ban,
  BriefcaseBusiness,
  CheckCircle2,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  Unlock,
  UserRound,
  UsersRound,
} from "lucide-react";

import { getApiErrorMessage } from "../../../api/apiError";
import {
  blockSupervisor,
  getSameSpecializationSupervisors,
  unblockSupervisor,
} from "../api/supervisorGovernanceApi";
import "../specializationSupervisors.css";

function extractSupervisors(responseData) {
  if (Array.isArray(responseData)) {
    return responseData;
  }

  if (Array.isArray(responseData?.supervisors)) {
    return responseData.supervisors;
  }

  if (Array.isArray(responseData?.data)) {
    return responseData.data;
  }

  return [];
}

function getSupervisorStatusLabel(supervisor) {
  if (supervisor?.is_active === false) {
    return "محظور";
  }

  return "نشط";
}

function getSupervisorTypeLabel(supervisor) {
  return supervisor?.is_volunteer ? "متطوع" : "رسمي";
}

export default function SpecializationSupervisorsPage() {
  const [supervisors, setSupervisors] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [selectedSupervisor, setSelectedSupervisor] = useState(null);
  const [actionType, setActionType] = useState("");
  const [reason, setReason] = useState("");
  const [actionError, setActionError] = useState("");
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);

  const loadSupervisors = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    setErrorMessage("");
    setSuccessMessage("");

    try {
      const response = await getSameSpecializationSupervisors();

      if (!response?.success) {
        setSupervisors([]);
        setErrorMessage(
          response?.message || "تعذر جلب مشرفي الاختصاص."
        );
        return;
      }

      setSupervisors(extractSupervisors(response.data));
    } catch (error) {
      setSupervisors([]);
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadSupervisors();
  }, [loadSupervisors]);

  const metrics = useMemo(() => {
    const total = supervisors.length;
    const active = supervisors.filter(
      (supervisor) => supervisor.is_active !== false
    ).length;
    const blocked = supervisors.filter(
      (supervisor) => supervisor.is_active === false
    ).length;
    const canBeBlocked = supervisors.filter(
      (supervisor) =>
        supervisor.is_active !== false && supervisor.can_be_blocked === true
    ).length;
    const withActiveProjects = supervisors.filter(
      (supervisor) => Number(supervisor.active_projects_count || 0) > 0
    ).length;

    return {
      total,
      active,
      blocked,
      canBeBlocked,
      withActiveProjects,
    };
  }, [supervisors]);

  function openActionDialog(supervisor, type) {
    setSelectedSupervisor(supervisor);
    setActionType(type);
    setReason("");
    setActionError("");
    setSuccessMessage("");
  }

  function closeActionDialog() {
    if (isSubmittingAction) {
      return;
    }

    setSelectedSupervisor(null);
    setActionType("");
    setReason("");
    setActionError("");
  }

  async function handleSubmitAction(event) {
    event.preventDefault();

    if (!selectedSupervisor || !actionType) {
      return;
    }

    const trimmedReason = reason.trim();

    if (trimmedReason.length < 10) {
      setActionError("السبب يجب أن يكون على الأقل 10 أحرف.");
      return;
    }

    setIsSubmittingAction(true);
    setActionError("");

    try {
      const response =
        actionType === "block"
          ? await blockSupervisor(selectedSupervisor.id, trimmedReason)
          : await unblockSupervisor(selectedSupervisor.id, trimmedReason);

      if (!response?.success) {
        setActionError(
          response?.message ||
            (actionType === "block"
              ? "تعذر حظر المشرف."
              : "تعذر فك حظر المشرف.")
        );
        return;
      }

      setSuccessMessage(
        response.message ||
          (actionType === "block"
            ? "تم حظر المشرف بنجاح."
            : "تم فك حظر المشرف بنجاح.")
      );

      closeActionDialog();
      await loadSupervisors(true);
    } catch (error) {
      setActionError(getApiErrorMessage(error));
    } finally {
      setIsSubmittingAction(false);
    }
  }

  if (isLoading) {
    return (
      <section className="specialization-supervisors-state-card">
        <LoaderCircle
          size={29}
          className="specialization-supervisors-spinner"
        />

        <div>
          <h2>جاري تحميل مشرفي الاختصاص</h2>
          <p>يتم الآن جلب المشرفين التابعين لنفس اختصاص المشرف الرئيسي.</p>
        </div>
      </section>
    );
  }

  if (errorMessage) {
    return (
      <section className="specialization-supervisors-state-card is-error">
        <AlertCircle size={29} />

        <div>
          <h2>تعذر تحميل مشرفي الاختصاص</h2>
          <p>{errorMessage}</p>
        </div>

        <button
          type="button"
          className="specialization-supervisors-retry-button"
          onClick={() => loadSupervisors()}
        >
          إعادة المحاولة
        </button>
      </section>
    );
  }

  return (
    <section className="specialization-supervisors-page">
      <div className="specialization-supervisors-header">
        <div>
          <span className="specialization-supervisors-kicker">
            حوكمة مشرفي الاختصاص
          </span>

          <h2>مشرفو الاختصاص</h2>

          <p>
            هذه الصفحة تعرض مشرفي نفس الاختصاص، وتستخدم الحقول القادمة
            من الباكند لتحديد إمكانية الحظر أو عرض سبب المنع.
          </p>
        </div>

        <button
          type="button"
          className="specialization-supervisors-refresh-button"
          onClick={() => loadSupervisors(true)}
          disabled={isRefreshing}
        >
          {isRefreshing ? (
            <LoaderCircle
              size={18}
              className="specialization-supervisors-spinner"
            />
          ) : (
            <RefreshCw size={18} />
          )}

          تحديث
        </button>
      </div>

      {successMessage && (
        <div className="specialization-supervisors-success-message">
          <CheckCircle2 size={18} />
          <span>{successMessage}</span>
        </div>
      )}

      <section className="specialization-supervisors-summary-grid">
        <article>
          <UsersRound size={21} />
          <span>إجمالي المشرفين</span>
          <strong>{metrics.total}</strong>
        </article>

        <article>
          <ShieldCheck size={21} />
          <span>نشطون</span>
          <strong>{metrics.active}</strong>
        </article>

        <article>
          <Ban size={21} />
          <span>محظورون</span>
          <strong>{metrics.blocked}</strong>
        </article>

        <article>
          <BriefcaseBusiness size={21} />
          <span>لديهم مشاريع نشطة</span>
          <strong>{metrics.withActiveProjects}</strong>
        </article>
      </section>

      {supervisors.length === 0 ? (
        <section className="specialization-supervisors-empty-card">
          <UsersRound size={32} />

          <div>
            <h3>لا يوجد مشرفون في هذا الاختصاص</h3>
            <p>عندما يضيف الآدمن مشرفين بنفس الاختصاص سيظهرون هنا.</p>
          </div>
        </section>
      ) : (
        <section className="specialization-supervisors-list-section">
          <div className="specialization-supervisors-list-heading">
            <div>
              <span>قائمة المشرفين</span>
              <h3>مشرفو نفس الاختصاص</h3>
            </div>

            <strong>{supervisors.length} مشرف</strong>
          </div>

          <div className="specialization-supervisors-list">
            {supervisors.map((supervisor) => {
              const isBlocked = supervisor.is_active === false;
              const canBlock =
                supervisor.is_active !== false &&
                supervisor.can_be_blocked === true;

              return (
                <article
                  className="specialization-supervisor-card"
                  key={supervisor.id}
                >
                  <div className="specialization-supervisor-top">
                    <div className="specialization-supervisor-profile">
                      <div className="specialization-supervisor-avatar">
                        {supervisor.profile_picture_url ? (
                          <img
                            src={supervisor.profile_picture_url}
                            alt={supervisor.name || "Supervisor"}
                          />
                        ) : (
                          <UserRound size={22} />
                        )}
                      </div>

                      <div>
                        <span>مشرف رقم #{supervisor.id}</span>
                        <h4>{supervisor.name || "مشرف غير محدد"}</h4>
                        <p>{supervisor.email || "لا يوجد بريد"}</p>
                      </div>
                    </div>

                    <span
                      className={
                        isBlocked
                          ? "specialization-supervisor-status is-blocked"
                          : "specialization-supervisor-status"
                      }
                    >
                      {getSupervisorStatusLabel(supervisor)}
                    </span>
                  </div>

                  <div className="specialization-supervisor-info-grid">
                    <div>
                      <span>الاختصاص</span>
                      <strong>
                        {supervisor.specialization || "غير محدد"}
                      </strong>
                    </div>

                    <div>
                      <span>نوع المشرف</span>
                      <strong>{getSupervisorTypeLabel(supervisor)}</strong>
                    </div>

                    <div>
                      <span>المشاريع النشطة</span>
                      <strong>
                        {supervisor.active_projects_count ?? 0}
                      </strong>
                    </div>

                    <div>
                      <span>قابل للحظر</span>
                      <strong>{canBlock ? "نعم" : "لا"}</strong>
                    </div>
                  </div>

                  {!isBlocked && !canBlock && supervisor.blocking_reason && (
                    <div className="specialization-supervisor-blocking-reason">
                      <AlertCircle size={17} />
                      <span>{supervisor.blocking_reason}</span>
                    </div>
                  )}

                  {isBlocked && (
                    <div className="specialization-supervisor-blocked-note">
                      هذا الحساب محظور حاليًا. يمكن فك الحظر بعد كتابة سبب
                      إداري واضح.
                    </div>
                  )}

                  <div className="specialization-supervisor-actions">
                    {isBlocked ? (
                      <button
                        type="button"
                        className="specialization-supervisor-unblock-button"
                        onClick={() =>
                          openActionDialog(supervisor, "unblock")
                        }
                      >
                        <Unlock size={17} />
                        فك الحظر
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="specialization-supervisor-block-button"
                        onClick={() => openActionDialog(supervisor, "block")}
                        disabled={!canBlock}
                        title={
                          !canBlock
                            ? supervisor.blocking_reason ||
                              "لا يمكن حظر هذا المشرف حاليًا."
                            : undefined
                        }
                      >
                        <Ban size={17} />
                        حظر المشرف
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {selectedSupervisor && (
        <div className="specialization-supervisor-dialog-overlay">
          <section
            className="specialization-supervisor-dialog-card"
            role="dialog"
            aria-modal="true"
          >
            <div className="specialization-supervisor-dialog-header">
              <div>
                <span>
                  {actionType === "block" ? "حظر مشرف" : "فك حظر مشرف"}
                </span>

                <h3>{selectedSupervisor.name || "مشرف غير محدد"}</h3>

                <p>
                  {actionType === "block"
                    ? "اكتب سبب الحظر الإداري. لن يتم السماح بالحظر إذا كان لدى المشرف مشاريع نشطة."
                    : "اكتب سبب فك الحظر. بعد نجاح العملية سيتمكن المشرف من الدخول بجلسة جديدة."}
                </p>
              </div>

              <button
                type="button"
                className="specialization-supervisor-dialog-close"
                onClick={closeActionDialog}
                disabled={isSubmittingAction}
              >
                إلغاء
              </button>
            </div>

            <div className="specialization-supervisor-dialog-target">
              <span>البريد الإلكتروني</span>
              <strong>{selectedSupervisor.email || "غير محدد"}</strong>
              <small>
                المشاريع النشطة:{" "}
                {selectedSupervisor.active_projects_count ?? 0}
              </small>
            </div>

            {actionError && (
              <div className="specialization-supervisor-dialog-error">
                <AlertCircle size={18} />
                <span>{actionError}</span>
              </div>
            )}

            <form
              className="specialization-supervisor-dialog-form"
              onSubmit={handleSubmitAction}
            >
              <label>
                <span>
                  {actionType === "block" ? "سبب الحظر *" : "سبب فك الحظر *"}
                </span>

                <textarea
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  rows="5"
                  disabled={isSubmittingAction}
                  placeholder={
                    actionType === "block"
                      ? "مثال: تم إيقاف صلاحية المشرف مؤقتًا بسبب مخالفة إدارية واضحة."
                      : "مثال: تمت معالجة السبب الإداري ويمكن إعادة تفعيل حساب المشرف."
                  }
                />
              </label>

              <div className="specialization-supervisor-dialog-actions">
                <button
                  type="button"
                  className="specialization-supervisor-cancel-button"
                  onClick={closeActionDialog}
                  disabled={isSubmittingAction}
                >
                  إلغاء
                </button>

                <button
                  type="submit"
                  className={
                    actionType === "block"
                      ? "specialization-supervisor-confirm-block-button"
                      : "specialization-supervisor-confirm-unblock-button"
                  }
                  disabled={isSubmittingAction}
                >
                  {isSubmittingAction ? (
                    <LoaderCircle
                      size={18}
                      className="specialization-supervisors-spinner"
                    />
                  ) : actionType === "block" ? (
                    <Ban size={18} />
                  ) : (
                    <Unlock size={18} />
                  )}

                  {isSubmittingAction
                    ? "جاري التنفيذ..."
                    : actionType === "block"
                      ? "تأكيد الحظر"
                      : "تأكيد فك الحظر"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}