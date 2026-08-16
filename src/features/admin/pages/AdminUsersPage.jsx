import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  LoaderCircle,
  RefreshCw,
  Shield,
  Unlock,
  UserRound,
  UsersRound,
} from "lucide-react";

import { getApiErrorMessage } from "../../../api/apiError";
import {
  blockAdminUser,
  getAdminUsers,
  unblockAdminUser,
} from "../api/adminApi";
import "../adminUsers.css";

const roleFilterOptions = [
  { value: "", label: "كل المستخدمين" },
  { value: "student", label: "الطلاب" },
  { value: "company", label: "الشركات" },
  { value: "supervisor", label: "المشرفون" },
];

const roleLabels = {
  admin: "آدمن",
  student: "طالب",
  company: "شركة",
  supervisor: "مشرف",
  supervisor_lead: "مشرف رئيسي",
};

const verificationLabels = {
  pending: "بانتظار التحقق",
  accepted: "مقبول",
  rejected: "مرفوض",
  verified: "موثق",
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

function getVerificationLabel(value) {
  return verificationLabels[value] || value || "غير محدد";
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

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);

  const [selectedRole, setSelectedRole] = useState("");
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [selectedUser, setSelectedUser] = useState(null);
  const [actionType, setActionType] = useState("");
  const [actionError, setActionError] = useState("");
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);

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
    const active = users.filter((user) => user.is_active !== false).length;
    const blocked = users.filter((user) => user.is_active === false).length;

    return {
      active,
      blocked,
      currentPage: pagination?.current_page ?? page,
      lastPage: pagination?.last_page ?? 1,
      total: pagination?.total ?? users.length,
    };
  }, [page, pagination, users]);

  function openActionDialog(user, type) {
    setSelectedUser(user);
    setActionType(type);
    setActionError("");
    setSuccessMessage("");
  }

  function closeActionDialog() {
    if (isSubmittingAction) {
      return;
    }

    setSelectedUser(null);
    setActionType("");
    setActionError("");
  }

  async function handleSubmitAction() {
    if (!selectedUser || !actionType) {
      return;
    }

    setIsSubmittingAction(true);
    setActionError("");

    try {
      const response =
        actionType === "block"
          ? await blockAdminUser(selectedUser.id)
          : await unblockAdminUser(selectedUser.id);

      if (!response?.status && !response?.success) {
        setActionError(
          response?.message ||
            (actionType === "block"
              ? "تعذر حظر المستخدم."
              : "تعذر فك حظر المستخدم.")
        );
        return;
      }

      setSuccessMessage(
        response.message ||
          (actionType === "block"
            ? "تم حظر المستخدم بنجاح."
            : "تم فك حظر المستخدم بنجاح.")
      );

      closeActionDialog();
      await loadUsers(true);
    } catch (error) {
      setActionError(getApiErrorMessage(error));
    } finally {
      setIsSubmittingAction(false);
    }
  }

  if (isLoading) {
    return (
      <section className="admin-users-state-card">
        <LoaderCircle size={29} className="admin-users-spinner" />

        <div>
          <h2>جاري تحميل المستخدمين</h2>
          <p>يتم الآن جلب قائمة المستخدمين من لوحة الآدمن.</p>
        </div>
      </section>
    );
  }

  if (errorMessage) {
    return (
      <section className="admin-users-state-card is-error">
        <AlertCircle size={29} />

        <div>
          <h2>تعذر تحميل المستخدمين</h2>
          <p>{errorMessage}</p>
        </div>

        <button
          type="button"
          className="admin-users-retry-button"
          onClick={() => loadUsers()}
        >
          إعادة المحاولة
        </button>
      </section>
    );
  }

  return (
    <section className="admin-users-page">
      <div className="admin-users-header">
        <div>
          <span className="admin-users-kicker">إدارة المستخدمين</span>

          <h2>المستخدمون والحظر</h2>

          <p>
            هذه الصفحة تعرض المستخدمين حسب الدور وتسمح للآدمن بحظر أو فك
            حظر الحسابات. مصدر user_id هو القائمة نفسها وليس قيمة ثابتة.
          </p>
        </div>

        <button
          type="button"
          className="admin-users-refresh-button"
          onClick={() => loadUsers(true)}
          disabled={isRefreshing}
        >
          {isRefreshing ? (
            <LoaderCircle size={18} className="admin-users-spinner" />
          ) : (
            <RefreshCw size={18} />
          )}

          تحديث
        </button>
      </div>

      {successMessage && (
        <div className="admin-users-success-message">
          <CheckCircle2 size={18} />
          <span>{successMessage}</span>
        </div>
      )}

      <section className="admin-users-toolbar">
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

        <div className="admin-users-pagination-summary">
          الصفحة {metrics.currentPage} من {metrics.lastPage} · الإجمالي{" "}
          {metrics.total}
        </div>
      </section>

      <section className="admin-users-summary-grid">
        <article>
          <UsersRound size={21} />
          <span>المعروضون</span>
          <strong>{users.length}</strong>
        </article>

        <article>
          <CheckCircle2 size={21} />
          <span>نشطون</span>
          <strong>{metrics.active}</strong>
        </article>

        <article>
          <Ban size={21} />
          <span>محظورون</span>
          <strong>{metrics.blocked}</strong>
        </article>

        <article>
          <Shield size={21} />
          <span>الفلتر الحالي</span>
          <strong>
            {roleFilterOptions.find((option) => option.value === selectedRole)
              ?.label || "كل المستخدمين"}
          </strong>
        </article>
      </section>

      {users.length === 0 ? (
        <section className="admin-users-empty-card">
          <UsersRound size={32} />

          <div>
            <h3>لا يوجد مستخدمون ضمن هذا الفلتر</h3>
            <p>جرّب تغيير الدور أو تحديث الصفحة.</p>
          </div>
        </section>
      ) : (
        <section className="admin-users-list-section">
          <div className="admin-users-list-heading">
            <div>
              <span>قائمة المستخدمين</span>
              <h3>المستخدمون المطابقون للفلتر</h3>
            </div>

            <strong>{users.length} مستخدم</strong>
          </div>

          <div className="admin-users-list">
            {users.map((user) => {
              const roles = getUserRoleNames(user);
              const isAdmin = roles.includes("admin");
              const isBlocked = user.is_active === false;

              return (
                <article className="admin-user-card" key={user.id}>
                  <div className="admin-user-top">
                    <div className="admin-user-profile">
                      <div className="admin-user-avatar">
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
                          ? "admin-user-status is-blocked"
                          : "admin-user-status"
                      }
                    >
                      {isBlocked ? "محظور" : "نشط"}
                    </span>
                  </div>

                  <div className="admin-user-info-grid">
                    <div>
                      <span>الأدوار</span>

                      <div className="admin-user-roles">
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
                      <span>حالة تحقق الآدمن</span>
                      <strong>
                        {getVerificationLabel(user.is_verified_by_admin)}
                      </strong>
                    </div>

                    <div>
                      <span>تاريخ الإنشاء</span>
                      <strong>{formatDateTime(user.created_at)}</strong>
                    </div>
                  </div>

                  {isAdmin && (
                    <div className="admin-user-protected-note">
                      حسابات الآدمن محمية ولا يتم حظرها من هذه الصفحة.
                    </div>
                  )}

                  <div className="admin-user-actions">
                    {isBlocked ? (
                      <button
                        type="button"
                        className="admin-user-unblock-button"
                        onClick={() => openActionDialog(user, "unblock")}
                        disabled={isAdmin}
                      >
                        <Unlock size={17} />
                        فك الحظر
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="admin-user-block-button"
                        onClick={() => openActionDialog(user, "block")}
                        disabled={isAdmin}
                      >
                        <Ban size={17} />
                        حظر المستخدم
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {metrics.lastPage > 1 && (
            <div className="admin-users-pagination-actions">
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

      {selectedUser && (
        <div className="admin-user-dialog-overlay">
          <section
            className="admin-user-dialog-card"
            role="dialog"
            aria-modal="true"
          >
            <div className="admin-user-dialog-header">
              <div>
                <span>
                  {actionType === "block"
                    ? "حظر مستخدم"
                    : "فك حظر مستخدم"}
                </span>

                <h3>{selectedUser.name || "مستخدم غير محدد"}</h3>

                <p>
                  {actionType === "block"
                    ? "سيتم تعطيل الحساب وحذف جلساته الحالية. لا يحتاج هذا الطلب إلى Body."
                    : "سيتم إعادة تفعيل الحساب، لكن المستخدم يحتاج لتسجيل دخول جديد."}
                </p>
              </div>

              <button
                type="button"
                className="admin-user-dialog-close"
                onClick={closeActionDialog}
                disabled={isSubmittingAction}
              >
                إلغاء
              </button>
            </div>

            <div className="admin-user-dialog-target">
              <span>البريد الإلكتروني</span>
              <strong>{selectedUser.email || "غير محدد"}</strong>
              <small>رقم المستخدم: #{selectedUser.id}</small>
            </div>

            {actionError && (
              <div className="admin-user-dialog-error">
                <AlertCircle size={18} />
                <span>{actionError}</span>
              </div>
            )}

            <div className="admin-user-dialog-actions">
              <button
                type="button"
                className="admin-user-cancel-button"
                onClick={closeActionDialog}
                disabled={isSubmittingAction}
              >
                إلغاء
              </button>

              <button
                type="button"
                className={
                  actionType === "block"
                    ? "admin-user-confirm-block-button"
                    : "admin-user-confirm-unblock-button"
                }
                onClick={handleSubmitAction}
                disabled={isSubmittingAction}
              >
                {isSubmittingAction ? (
                  <LoaderCircle size={18} className="admin-users-spinner" />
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
          </section>
        </div>
      )}
    </section>
  );
}