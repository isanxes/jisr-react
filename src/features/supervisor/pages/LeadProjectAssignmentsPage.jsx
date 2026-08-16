import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  AlertCircle,
  ArrowLeftRight,
  CalendarDays,
  CheckCircle2,
  Eye,
  FolderKanban,
  LoaderCircle,
  RefreshCw,
  Search,
  UserRound,
} from "lucide-react";

import { getApiErrorMessage } from "../../../api/apiError";
import {
  changeProjectAssignmentSupervisor,
  getLeadProjectAssignments,
  getSameSpecializationSupervisors,
} from "../api/supervisorGovernanceApi";
import "../leadProjectAssignments.css";

const assignmentStatusLabels = {
  pending: "بانتظار الإسناد",
  assigned: "مُسند",
  in_progress: "قيد التنفيذ",
  submitted: "تم التسليم",
  under_review: "قيد المراجعة",
};

const assignmentStatusOptions = [
  { value: "", label: "كل الحالات النشطة" },
  { value: "pending", label: "بانتظار الإسناد" },
  { value: "assigned", label: "مُسند" },
  { value: "in_progress", label: "قيد التنفيذ" },
  { value: "submitted", label: "تم التسليم" },
  { value: "under_review", label: "قيد المراجعة" },
];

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

function getAssignmentStatusLabel(status) {
  return assignmentStatusLabels[status] || status || "غير محدد";
}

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

export default function LeadProjectAssignmentsPage() {
  const [assignments, setAssignments] = useState([]);
  const [supervisors, setSupervisors] = useState([]);
  const [pagination, setPagination] = useState(null);

  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedSupervisorId, setSelectedSupervisorId] = useState("");
  const [searchDraft, setSearchDraft] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);

  const [isLoadingAssignments, setIsLoadingAssignments] = useState(true);
  const [isLoadingSupervisors, setIsLoadingSupervisors] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [assignmentsError, setAssignmentsError] = useState("");
  const [supervisorsError, setSupervisorsError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [replacementSupervisorId, setReplacementSupervisorId] = useState("");
  const [changeReason, setChangeReason] = useState("");
  const [changeError, setChangeError] = useState("");
  const [isChangingSupervisor, setIsChangingSupervisor] = useState(false);

  const loadSupervisors = useCallback(async (isManualRefresh = false) => {
    if (!isManualRefresh) {
      setIsLoadingSupervisors(true);
    }

    setSupervisorsError("");

    try {
      const response = await getSameSpecializationSupervisors();

      if (!response?.success) {
        setSupervisors([]);
        setSupervisorsError(
          response?.message || "تعذر جلب مشرفي الاختصاص."
        );
        return;
      }

      setSupervisors(extractSupervisors(response.data));
    } catch (error) {
      setSupervisors([]);
      setSupervisorsError(getApiErrorMessage(error));
    } finally {
      setIsLoadingSupervisors(false);
    }
  }, []);

  const loadAssignments = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoadingAssignments(true);
      }

      setAssignmentsError("");
      setSuccessMessage("");

      try {
        const response = await getLeadProjectAssignments({
          status: selectedStatus,
          supervisorId: selectedSupervisorId,
          search: searchQuery,
          page,
          perPage: 15,
        });

        if (!response?.success) {
          setAssignments([]);
          setPagination(null);
          setAssignmentsError(
            response?.message || "تعذر جلب مشاريع الاختصاص."
          );
          return;
        }

        setAssignments(
          Array.isArray(response.data?.assignments)
            ? response.data.assignments
            : []
        );

        setPagination(response.data?.pagination || null);
      } catch (error) {
        setAssignments([]);
        setPagination(null);
        setAssignmentsError(getApiErrorMessage(error));
      } finally {
        setIsLoadingAssignments(false);
        setIsRefreshing(false);
      }
    },
    [page, searchQuery, selectedStatus, selectedSupervisorId]
  );

  useEffect(() => {
    loadSupervisors();
  }, [loadSupervisors]);

  useEffect(() => {
    loadAssignments();
  }, [loadAssignments]);

  const metrics = useMemo(() => {
    return {
      currentPage: pagination?.current_page ?? page,
      lastPage: pagination?.last_page ?? 1,
      total: pagination?.total ?? assignments.length,
    };
  }, [assignments.length, page, pagination]);

  const replacementCandidates = useMemo(() => {
    if (!selectedAssignment) {
      return [];
    }

    const currentSupervisorId = Number(selectedAssignment.supervisor?.id);

    return supervisors.filter((supervisor) => {
      return (
        Number(supervisor.id) !== currentSupervisorId &&
        supervisor.is_active !== false
      );
    });
  }, [selectedAssignment, supervisors]);

  function applySearch(event) {
    event.preventDefault();
    setPage(1);
    setSearchQuery(searchDraft.trim());
  }

  function clearFilters() {
    setSelectedStatus("");
    setSelectedSupervisorId("");
    setSearchDraft("");
    setSearchQuery("");
    setPage(1);
  }

  async function refreshAll() {
    await Promise.all([loadAssignments(true), loadSupervisors(true)]);
  }

  function openChangeSupervisorDialog(assignment) {
    setSelectedAssignment(assignment);
    setReplacementSupervisorId("");
    setChangeReason("");
    setChangeError("");
    setSuccessMessage("");
  }

  function closeChangeSupervisorDialog() {
    if (isChangingSupervisor) {
      return;
    }

    setSelectedAssignment(null);
    setReplacementSupervisorId("");
    setChangeReason("");
    setChangeError("");
  }

  async function handleChangeSupervisor(event) {
    event.preventDefault();

    if (!selectedAssignment) {
      return;
    }

    if (!replacementSupervisorId) {
      setChangeError("اختر المشرف البديل أولًا.");
      return;
    }

    if (
      Number(replacementSupervisorId) ===
      Number(selectedAssignment.supervisor?.id)
    ) {
      setChangeError("لا يمكن اختيار نفس المشرف الحالي.");
      return;
    }

    const trimmedReason = changeReason.trim();

    if (trimmedReason.length < 10) {
      setChangeError("سبب تغيير المشرف يجب أن يكون على الأقل 10 أحرف.");
      return;
    }

    setIsChangingSupervisor(true);
    setChangeError("");

    try {
      const response = await changeProjectAssignmentSupervisor(
        selectedAssignment.id,
        replacementSupervisorId,
        trimmedReason
      );

      if (!response?.success) {
        setChangeError(
          response?.message || "تعذر تغيير مشرف المشروع."
        );
        return;
      }

      setSuccessMessage(response.message || "تم تغيير مشرف المشروع بنجاح.");
      closeChangeSupervisorDialog();
      await refreshAll();
    } catch (error) {
      setChangeError(getApiErrorMessage(error));
    } finally {
      setIsChangingSupervisor(false);
    }
  }

  if (isLoadingAssignments) {
    return (
      <section className="lead-assignments-state-card">
        <LoaderCircle size={29} className="lead-assignments-spinner" />

        <div>
          <h2>جاري تحميل مشاريع الاختصاص</h2>
          <p>يتم الآن جلب المشاريع النشطة التابعة لمشرفي نفس الاختصاص.</p>
        </div>
      </section>
    );
  }

  if (assignmentsError) {
    return (
      <section className="lead-assignments-state-card is-error">
        <AlertCircle size={29} />

        <div>
          <h2>تعذر تحميل مشاريع الاختصاص</h2>
          <p>{assignmentsError}</p>
        </div>

        <button
          type="button"
          className="lead-assignments-retry-button"
          onClick={() => loadAssignments()}
        >
          إعادة المحاولة
        </button>
      </section>
    );
  }

  return (
    <section className="lead-project-assignments-page">
      <div className="lead-assignments-header">
        <div>
          <span className="lead-assignments-kicker">
            إدارة مشاريع الاختصاص
          </span>

          <h2>مشاريع الاختصاص</h2>

          <p>
            هذه الصفحة تعرض المشاريع النشطة ضمن اختصاص المشرف الرئيسي،
            وتسمح بتغيير المشرف المسؤول بدون أي IDs ثابتة.
          </p>
        </div>

        <button
          type="button"
          className="lead-assignments-refresh-button"
          onClick={refreshAll}
          disabled={isRefreshing}
        >
          {isRefreshing ? (
            <LoaderCircle
              size={18}
              className="lead-assignments-spinner"
            />
          ) : (
            <RefreshCw size={18} />
          )}

          تحديث
        </button>
      </div>

      {successMessage && (
        <div className="lead-assignments-success-message">
          <CheckCircle2 size={18} />
          <span>{successMessage}</span>
        </div>
      )}

      {supervisorsError && (
        <div className="lead-assignments-warning-message">
          <AlertCircle size={18} />
          <span>{supervisorsError}</span>
        </div>
      )}

      <section className="lead-assignments-toolbar">
        <form className="lead-assignments-search-form" onSubmit={applySearch}>
          <label>
            <span>بحث</span>

            <div className="lead-assignments-search-input">
              <Search size={17} />
              <input
                type="search"
                value={searchDraft}
                onChange={(event) => setSearchDraft(event.target.value)}
                placeholder="ابحث باسم المشروع أو المشرف..."
              />
            </div>
          </label>

          <button type="submit">بحث</button>
        </form>

        <label>
          <span>حالة المشروع</span>

          <select
            value={selectedStatus}
            onChange={(event) => {
              setSelectedStatus(event.target.value);
              setPage(1);
            }}
          >
            {assignmentStatusOptions.map((option) => (
              <option key={option.value || "all"} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span>المشرف الحالي</span>

          <select
            value={selectedSupervisorId}
            onChange={(event) => {
              setSelectedSupervisorId(event.target.value);
              setPage(1);
            }}
            disabled={isLoadingSupervisors}
          >
            <option value="">كل المشرفين</option>

            {supervisors.map((supervisor) => (
              <option key={supervisor.id} value={supervisor.id}>
                {supervisor.name} - {supervisor.email}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          className="lead-assignments-clear-button"
          onClick={clearFilters}
        >
          مسح الفلاتر
        </button>
      </section>

      <section className="lead-assignments-summary-card">
        <div>
          <span>الإجمالي</span>
          <strong>{metrics.total}</strong>
          <small>مشروع نشط</small>
        </div>

        <div>
          <span>الصفحة الحالية</span>
          <strong>{metrics.currentPage}</strong>
          <small>من {metrics.lastPage}</small>
        </div>

        <div>
          <span>مصدر البيانات</span>
          <strong>lead/project-assignments</strong>
          <small>بدون Postman أو IDs ثابتة</small>
        </div>
      </section>

      {assignments.length === 0 ? (
        <section className="lead-assignments-empty-card">
          <FolderKanban size={32} />

          <div>
            <h3>لا توجد مشاريع مطابقة</h3>
            <p>
              جرّب تغيير الفلاتر أو البحث. تظهر هنا فقط المشاريع النشطة
              القابلة لإدارة المشرف.
            </p>
          </div>
        </section>
      ) : (
        <section className="lead-assignments-list-section">
          <div className="lead-assignments-list-heading">
            <div>
              <span>قائمة المشاريع</span>
              <h3>المشاريع المطابقة للفلاتر</h3>
            </div>

            <strong>{assignments.length} مشروع</strong>
          </div>

          <div className="lead-assignments-list">
            {assignments.map((assignment) => (
              <article className="lead-assignment-card" key={assignment.id}>
                <div className="lead-assignment-card-top">
                  <div>
                    <span>تكليف رقم #{assignment.id}</span>

                    <h4>
                      {assignment.project_template?.title || "مشروع غير محدد"}
                    </h4>

                    <p>
                      المستوى:{" "}
                      {assignment.project_template?.level || "غير محدد"}
                    </p>
                  </div>

                  <span className="lead-assignment-status-badge">
                    {getAssignmentStatusLabel(assignment.status)}
                  </span>
                </div>

                <div className="lead-assignment-info-grid">
                  <div>
                    <UserRound size={17} />
                    <span>المشرف الحالي</span>
                    <strong>
                      {assignment.supervisor?.name || "غير محدد"}
                    </strong>
                    <small>
                      {assignment.supervisor?.email || "لا يوجد بريد"}
                    </small>
                  </div>

                  <div>
                    <span>اختصاص المشرف</span>
                    <strong>
                      {assignment.supervisor?.specialization || "غير محدد"}
                    </strong>
                    <small>
                      {assignment.supervisor?.is_active === false
                        ? "محظور / غير نشط"
                        : "نشط"}
                    </small>
                  </div>

                  <div>
                    <span>نسبة الإنجاز</span>
                    <strong>{assignment.progress_percentage || 0}%</strong>
                  </div>

                  <div>
                    <CalendarDays size={17} />
                    <span>تاريخ الإسناد</span>
                    <strong>{formatDateTime(assignment.assigned_at)}</strong>
                  </div>
                </div>

                {assignment.evaluation ? (
                  <div className="lead-assignment-evaluation-box">
                    <div>
                      <span>آخر تقييم</span>

                      <strong>
                        الحالة:{" "}
                        {assignment.evaluation.status || "غير محددة"}
                      </strong>

                      <small>
                        الدرجة:{" "}
                        {assignment.evaluation.final_grade || "غير محددة"}
                      </small>
                    </div>

                    <Link
                      to={`/supervisor/evaluations/${assignment.evaluation.id}`}
                    >
                      <Eye size={15} />
                      عرض التقييم
                    </Link>
                  </div>
                ) : (
                  <div className="lead-assignment-no-evaluation">
                    لا يوجد تقييم مرتبط بهذا المشروع حاليًا.
                  </div>
                )}

                <div className="lead-assignment-actions">
                  <button
                    type="button"
                    className="lead-assignment-change-button"
                    onClick={() => openChangeSupervisorDialog(assignment)}
                    disabled={!assignment.actions?.can_change_supervisor}
                  >
                    <ArrowLeftRight size={17} />
                    تغيير المشرف
                  </button>
                </div>
              </article>
            ))}
          </div>

          {metrics.lastPage > 1 && (
            <div className="lead-assignments-pagination-actions">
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

      {selectedAssignment && (
        <div className="lead-change-dialog-overlay">
          <section
            className="lead-change-dialog-card"
            role="dialog"
            aria-modal="true"
          >
            <div className="lead-change-dialog-header">
              <div>
                <span>تغيير مشرف المشروع</span>

                <h3>
                  {selectedAssignment.project_template?.title ||
                    "مشروع غير محدد"}
                </h3>

                <p>
                  اختر مشرفًا بديلًا من نفس الاختصاص واكتب سبب التغيير.
                  سيتم استخدام assignment.id من القائمة الحالية.
                </p>
              </div>

              <button
                type="button"
                className="lead-change-dialog-close"
                onClick={closeChangeSupervisorDialog}
                disabled={isChangingSupervisor}
              >
                إلغاء
              </button>
            </div>

            <div className="lead-change-current-supervisor">
              <span>المشرف الحالي</span>
              <strong>
                {selectedAssignment.supervisor?.name || "غير محدد"}
              </strong>
              <small>
                {selectedAssignment.supervisor?.email || "لا يوجد بريد"}
              </small>
            </div>

            {changeError && (
              <div className="lead-change-dialog-error">
                <AlertCircle size={18} />
                <span>{changeError}</span>
              </div>
            )}

            <form
              className="lead-change-dialog-form"
              onSubmit={handleChangeSupervisor}
            >
              <label>
                <span>المشرف البديل *</span>

                <select
                  value={replacementSupervisorId}
                  onChange={(event) =>
                    setReplacementSupervisorId(event.target.value)
                  }
                  disabled={isChangingSupervisor}
                >
                  <option value="">اختر مشرفًا بديلًا</option>

                  {replacementCandidates.map((supervisor) => (
                    <option key={supervisor.id} value={supervisor.id}>
                      {supervisor.name} - {supervisor.email}
                    </option>
                  ))}
                </select>
              </label>

              {replacementCandidates.length === 0 && (
                <div className="lead-change-no-candidates">
                  لا يوجد مشرف بديل نشط متاح من نفس الاختصاص حاليًا.
                </div>
              )}

              <label>
                <span>سبب تغيير المشرف *</span>

                <textarea
                  value={changeReason}
                  onChange={(event) => setChangeReason(event.target.value)}
                  rows="5"
                  disabled={isChangingSupervisor}
                  placeholder="مثال: المشرف الحالي غير متاح ويجب نقل المشروع لمشرف آخر لضمان المتابعة."
                />
              </label>

              <div className="lead-change-dialog-actions">
                <button
                  type="button"
                  className="lead-change-cancel-button"
                  onClick={closeChangeSupervisorDialog}
                  disabled={isChangingSupervisor}
                >
                  إلغاء
                </button>

                <button
                  type="submit"
                  className="lead-change-submit-button"
                  disabled={
                    isChangingSupervisor || replacementCandidates.length === 0
                  }
                >
                  {isChangingSupervisor ? (
                    <LoaderCircle
                      size={18}
                      className="lead-assignments-spinner"
                    />
                  ) : (
                    <ArrowLeftRight size={18} />
                  )}

                  {isChangingSupervisor
                    ? "جاري التغيير..."
                    : "تأكيد تغيير المشرف"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}