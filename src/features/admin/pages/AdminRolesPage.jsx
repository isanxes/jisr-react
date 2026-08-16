import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Crown,
  LoaderCircle,
  RefreshCw,
  Shield,
  ShieldMinus,
  ShieldPlus,
  UserRound,
  UsersRound,
} from "lucide-react";

import { getApiErrorMessage } from "../../../api/apiError";
import { getAdminUsers, updateAdminUserRole } from "../api/adminApi";
import "../adminRoles.css";

const roleFilterOptions = [
  { value: "", label: "كل المستخدمين" },
  { value: "student", label: "الطلاب" },
  { value: "supervisor", label: "المشرفون" },
];

const specializationOptions = [
  { value: "backend", label: "Backend" },
  { value: "frontend", label: "Frontend" },
  { value: "flutter", label: "Flutter" },
  { value: "ai", label: "AI" },
  { value: "devops", label: "DevOps" },
];

const roleLabels = {
  admin: "آدمن",
  student: "طالب",
  company: "شركة",
  supervisor: "مشرف",
  supervisor_lead: "مشرف رئيسي",
};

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

function getRoleLabel(role) {
  return roleLabels[role] || role;
}

function getUserStatusLabel(user) {
  return user?.is_active === false ? "محظور" : "نشط";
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

function canAddSupervisor(user, roles) {
  return (
    user?.is_active !== false &&
    roles.includes("student") &&
    !roles.includes("supervisor") &&
    !roles.includes("admin") &&
    !roles.includes("company")
  );
}

function canAddLead(user, roles) {
  return (
    user?.is_active !== false &&
    roles.includes("supervisor") &&
    !roles.includes("supervisor_lead")
  );
}

function canRemoveLead(roles) {
  return roles.includes("supervisor_lead");
}

function canRemoveSupervisor(roles) {
  return roles.includes("supervisor") && !roles.includes("supervisor_lead");
}

export default function AdminRolesPage() {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);

  const [selectedRole, setSelectedRole] = useState("");
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [selectedUser, setSelectedUser] = useState(null);
  const [roleAction, setRoleAction] = useState("");
  const [actionError, setActionError] = useState("");
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);

  const [supervisorForm, setSupervisorForm] = useState({
    specialization: "backend",
    isVolunteer: false,
  });

  const loadUsers = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      setErrorMessage("");
      setSuccessMessage("");

      try {
        const response = await getAdminUsers({
          role: selectedRole,
          page,
          perPage: 20,
        });

        if (!response?.status && !response?.success) {
          setUsers([]);
          setPagination(null);
          setErrorMessage(response?.message || "تعذر جلب المستخدمين.");
          return;
        }

        setUsers(
          Array.isArray(response.data?.users) ? response.data.users : []
        );

        setPagination(response.data?.pagination || null);
      } catch (error) {
        setUsers([]);
        setPagination(null);
        setErrorMessage(getApiErrorMessage(error));
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [page, selectedRole]
  );

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const metrics = useMemo(() => {
    const supervisors = users.filter((user) =>
      getUserRoleNames(user).includes("supervisor")
    ).length;

    const leads = users.filter((user) =>
      getUserRoleNames(user).includes("supervisor_lead")
    ).length;

    return {
      supervisors,
      leads,
      currentPage: pagination?.current_page ?? page,
      lastPage: pagination?.last_page ?? 1,
      total: pagination?.total ?? users.length,
    };
  }, [page, pagination, users]);

  function openRoleDialog(user, action) {
    setSelectedUser(user);
    setRoleAction(action);
    setActionError("");
    setSuccessMessage("");

    const profile = user?.supervisor_profile || {};

    setSupervisorForm({
      specialization: profile.specialization || "backend",
      isVolunteer: Boolean(profile.is_volunteer),
    });
  }

  function closeRoleDialog() {
    if (isSubmittingAction) {
      return;
    }

    setSelectedUser(null);
    setRoleAction("");
    setActionError("");
    setSupervisorForm({
      specialization: "backend",
      isVolunteer: false,
    });
  }

  function getActionConfig() {
    if (roleAction === "add_supervisor") {
      return {
        operation: "add",
        role: "supervisor",
        title: "إضافة دور مشرف",
        description:
          "سيبقى المستخدم طالبًا، وسيضاف له دور مشرف مع إنشاء/تحديث ملف المشرف.",
        confirmLabel: "إضافة دور مشرف",
        requiresSupervisorData: true,
      };
    }

    if (roleAction === "add_lead") {
      return {
        operation: "add",
        role: "supervisor_lead",
        title: "ترقية إلى مشرف رئيسي",
        description:
          "سيحتفظ المستخدم بدور المشرف، ويضاف له دور المشرف الرئيسي لاختصاصه.",
        confirmLabel: "ترقية إلى مشرف رئيسي",
        requiresSupervisorData: false,
      };
    }

    if (roleAction === "remove_lead") {
      return {
        operation: "remove",
        role: "supervisor_lead",
        title: "إزالة دور المشرف الرئيسي",
        description:
          "سيبقى المستخدم مشرفًا عاديًا، لكن ستُزال صلاحيات المشرف الرئيسي.",
        confirmLabel: "إزالة دور المشرف الرئيسي",
        requiresSupervisorData: false,
      };
    }

    if (roleAction === "remove_supervisor") {
      return {
        operation: "remove",
        role: "supervisor",
        title: "إزالة دور المشرف",
        description:
          "هذه العملية حساسة. إذا كان لدى المشرف مشاريع نشطة سيرفضها الخادم.",
        confirmLabel: "إزالة دور المشرف",
        requiresSupervisorData: false,
      };
    }

    return null;
  }

  async function handleSubmitRoleAction(event) {
    event.preventDefault();

    const actionConfig = getActionConfig();

    if (!selectedUser || !actionConfig) {
      return;
    }

    setIsSubmittingAction(true);
    setActionError("");

    try {
      const response = await updateAdminUserRole(selectedUser.id, {
        operation: actionConfig.operation,
        role: actionConfig.role,
        roleData: actionConfig.requiresSupervisorData
          ? supervisorForm
          : null,
      });

      if (!response?.status && !response?.success) {
        setActionError(
          response?.message || "تعذر تنفيذ تعديل الدور."
        );
        return;
      }

      setSuccessMessage(response.message || "تم تعديل الدور بنجاح.");
      closeRoleDialog();
      await loadUsers(true);
    } catch (error) {
      setActionError(getApiErrorMessage(error));
    } finally {
      setIsSubmittingAction(false);
    }
  }

  if (isLoading) {
    return (
      <section className="admin-roles-state-card">
        <LoaderCircle size={29} className="admin-roles-spinner" />

        <div>
          <h2>جاري تحميل إدارة الأدوار</h2>
          <p>يتم الآن جلب المستخدمين وأدوارهم الحالية.</p>
        </div>
      </section>
    );
  }

  if (errorMessage) {
    return (
      <section className="admin-roles-state-card is-error">
        <AlertCircle size={29} />

        <div>
          <h2>تعذر تحميل إدارة الأدوار</h2>
          <p>{errorMessage}</p>
        </div>

        <button
          type="button"
          className="admin-roles-retry-button"
          onClick={() => loadUsers()}
        >
          إعادة المحاولة
        </button>
      </section>
    );
  }

  const actionConfig = getActionConfig();

  return (
    <section className="admin-roles-page">
      <div className="admin-roles-header">
        <div>
          <span className="admin-roles-kicker">إدارة الأدوار</span>

          <h2>أدوار المشرفين</h2>

          <p>
            من هنا يدير الآدمن أدوار supervisor و supervisor_lead.
            جميع العمليات تعتمد على selectedUser.id القادم من قائمة
            المستخدمين.
          </p>
        </div>

        <button
          type="button"
          className="admin-roles-refresh-button"
          onClick={() => loadUsers(true)}
          disabled={isRefreshing}
        >
          {isRefreshing ? (
            <LoaderCircle size={18} className="admin-roles-spinner" />
          ) : (
            <RefreshCw size={18} />
          )}

          تحديث
        </button>
      </div>

      {successMessage && (
        <div className="admin-roles-success-message">
          <CheckCircle2 size={18} />
          <span>{successMessage}</span>
        </div>
      )}

      <section className="admin-roles-toolbar">
        <label>
          <span>فلترة حسب الدور</span>

          <select
            value={selectedRole}
            onChange={(event) => {
              setSelectedRole(event.target.value);
              setPage(1);
            }}
          >
            {roleFilterOptions.map((option) => (
              <option key={option.value || "all"} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <div className="admin-roles-pagination-summary">
          الصفحة {metrics.currentPage} من {metrics.lastPage} · الإجمالي{" "}
          {metrics.total}
        </div>
      </section>

      <section className="admin-roles-summary-grid">
        <article>
          <UsersRound size={21} />
          <span>المعروضون</span>
          <strong>{users.length}</strong>
        </article>

        <article>
          <Shield size={21} />
          <span>مشرفون</span>
          <strong>{metrics.supervisors}</strong>
        </article>

        <article>
          <Crown size={21} />
          <span>مشرفون رئيسيون</span>
          <strong>{metrics.leads}</strong>
        </article>
      </section>

      {users.length === 0 ? (
        <section className="admin-roles-empty-card">
          <UsersRound size={32} />

          <div>
            <h3>لا يوجد مستخدمون ضمن هذا الفلتر</h3>
            <p>غيّر الفلتر أو حدّث الصفحة.</p>
          </div>
        </section>
      ) : (
        <section className="admin-roles-list-section">
          <div className="admin-roles-list-heading">
            <div>
              <span>قائمة المستخدمين</span>
              <h3>اختيار مستخدم لإدارة أدواره</h3>
            </div>

            <strong>{users.length} مستخدم</strong>
          </div>

          <div className="admin-roles-list">
            {users.map((user) => {
              const roles = getUserRoleNames(user);
              const hasSupervisor = roles.includes("supervisor");
              const hasLead = roles.includes("supervisor_lead");
              const isBlocked = user.is_active === false;

              return (
                <article className="admin-role-card" key={user.id}>
                  <div className="admin-role-card-top">
                    <div className="admin-role-profile">
                      <div className="admin-role-avatar">
                        {user.profile_picture_url ? (
                          <img
                            src={user.profile_picture_url}
                            alt={user.name || "User"}
                          />
                        ) : (
                          <UserRound size={22} />
                        )}
                      </div>

                      <div>
                        <span>مستخدم رقم #{user.id}</span>
                        <h4>{user.name || "مستخدم غير محدد"}</h4>
                        <p>{user.email || "لا يوجد بريد"}</p>
                      </div>
                    </div>

                    <span
                      className={
                        isBlocked
                          ? "admin-role-status is-blocked"
                          : "admin-role-status"
                      }
                    >
                      {getUserStatusLabel(user)}
                    </span>
                  </div>

                  <div className="admin-role-info-grid">
                    <div>
                      <span>الأدوار الحالية</span>

                      <div className="admin-role-badges">
                        {roles.length > 0 ? (
                          roles.map((role) => (
                            <strong key={role}>
                              {getRoleLabel(role)}
                            </strong>
                          ))
                        ) : (
                          <strong>لا يوجد دور</strong>
                        )}
                      </div>
                    </div>

                    <div>
                      <span>اختصاص المشرف</span>
                      <strong>
                        {user.supervisor_profile?.specialization ||
                          "غير محدد"}
                      </strong>
                    </div>

                    <div>
                      <span>متطوع</span>
                      <strong>
                        {user.supervisor_profile?.is_volunteer
                          ? "نعم"
                          : "لا"}
                      </strong>
                    </div>

                    <div>
                      <span>تاريخ الإنشاء</span>
                      <strong>{formatDateTime(user.created_at)}</strong>
                    </div>
                  </div>

                  {isBlocked && (
                    <div className="admin-role-warning-note">
                      المستخدم غير نشط، لذلك لا تظهر له عمليات إضافة أدوار
                      إشرافية.
                    </div>
                  )}

                  {hasLead && (
                    <div className="admin-role-warning-note">
                      لإزالة دور المشرف كاملًا يجب إزالة دور المشرف الرئيسي
                      أولًا.
                    </div>
                  )}

                  <div className="admin-role-actions">
                    {canAddSupervisor(user, roles) && (
                      <button
                        type="button"
                        className="admin-role-add-supervisor-button"
                        onClick={() =>
                          openRoleDialog(user, "add_supervisor")
                        }
                      >
                        <ShieldPlus size={17} />
                        إضافة مشرف
                      </button>
                    )}

                    {canAddLead(user, roles) && (
                      <button
                        type="button"
                        className="admin-role-add-lead-button"
                        onClick={() => openRoleDialog(user, "add_lead")}
                      >
                        <Crown size={17} />
                        تعيين مشرف رئيسي
                      </button>
                    )}

                    {canRemoveLead(roles) && (
                      <button
                        type="button"
                        className="admin-role-remove-lead-button"
                        onClick={() => openRoleDialog(user, "remove_lead")}
                      >
                        <ShieldMinus size={17} />
                        إزالة المشرف الرئيسي
                      </button>
                    )}

                    {canRemoveSupervisor(roles) && (
                      <button
                        type="button"
                        className="admin-role-remove-supervisor-button"
                        onClick={() =>
                          openRoleDialog(user, "remove_supervisor")
                        }
                      >
                        <ShieldMinus size={17} />
                        إزالة المشرف
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {metrics.lastPage > 1 && (
            <div className="admin-roles-pagination-actions">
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

      {selectedUser && actionConfig && (
        <div className="admin-role-dialog-overlay">
          <section
            className="admin-role-dialog-card"
            role="dialog"
            aria-modal="true"
          >
            <div className="admin-role-dialog-header">
              <div>
                <span>{actionConfig.title}</span>

                <h3>{selectedUser.name || "مستخدم غير محدد"}</h3>

                <p>{actionConfig.description}</p>
              </div>

              <button
                type="button"
                className="admin-role-dialog-close"
                onClick={closeRoleDialog}
                disabled={isSubmittingAction}
              >
                إلغاء
              </button>
            </div>

            <div className="admin-role-dialog-target">
              <span>المستخدم المستهدف</span>
              <strong>{selectedUser.email || "غير محدد"}</strong>
              <small>رقم المستخدم: #{selectedUser.id}</small>
            </div>

            {actionError && (
              <div className="admin-role-dialog-error">
                <AlertCircle size={18} />
                <span>{actionError}</span>
              </div>
            )}

            <form
              className="admin-role-dialog-form"
              onSubmit={handleSubmitRoleAction}
            >
              {actionConfig.requiresSupervisorData && (
                <div className="admin-role-supervisor-fields">
                  <label>
                    <span>اختصاص المشرف *</span>

                    <select
                      value={supervisorForm.specialization}
                      onChange={(event) =>
                        setSupervisorForm((current) => ({
                          ...current,
                          specialization: event.target.value,
                        }))
                      }
                      disabled={isSubmittingAction}
                    >
                      {specializationOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="admin-role-volunteer-checkbox">
                    <input
                      type="checkbox"
                      checked={supervisorForm.isVolunteer}
                      onChange={(event) =>
                        setSupervisorForm((current) => ({
                          ...current,
                          isVolunteer: event.target.checked,
                        }))
                      }
                      disabled={isSubmittingAction}
                    />

                    <span>مشرف متطوع</span>
                  </label>
                </div>
              )}

              <div className="admin-role-dialog-actions">
                <button
                  type="button"
                  className="admin-role-cancel-button"
                  onClick={closeRoleDialog}
                  disabled={isSubmittingAction}
                >
                  إلغاء
                </button>

                <button
                  type="submit"
                  className="admin-role-confirm-button"
                  disabled={isSubmittingAction}
                >
                  {isSubmittingAction ? (
                    <LoaderCircle
                      size={18}
                      className="admin-roles-spinner"
                    />
                  ) : (
                    <CheckCircle2 size={18} />
                  )}

                  {isSubmittingAction
                    ? "جاري التنفيذ..."
                    : actionConfig.confirmLabel}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}