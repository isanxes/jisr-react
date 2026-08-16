import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Eye,
  Globe2,
  LoaderCircle,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  ShieldCheck,
  ShieldX,
  UserRound,
  XCircle,
} from "lucide-react";

import { getApiErrorMessage } from "../../../api/apiError";
import {
  getAdminCompanyDetails,
  getAdminUnverifiedCompanies,
  rejectAdminCompany,
  verifyAdminCompany,
} from "../api/adminApi";
import "../adminCompanyVerification.css";

function getCompanyId(company) {
  return (
    company?.id ??
    company?.company_id ??
    company?.id_Company ??
    company?.id_company ??
    null
  );
}

function getCompanyName(company) {
  return (
    company?.name ||
    company?.company_name ||
    company?.commercial_name ||
    "شركة غير محددة"
  );
}

function getCompanyEmail(company) {
  return (
    company?.email ||
    company?.company_email ||
    company?.contact_email ||
    company?.owner?.email ||
    company?.user?.email ||
    "لا يوجد بريد"
  );
}

function getCompanyPhone(company) {
  return (
    company?.phone ||
    company?.phone_number ||
    company?.contact_phone ||
    company?.owner?.phone ||
    "غير محدد"
  );
}

function getCompanyLocation(company) {
  return (
    company?.location ||
    company?.address ||
    company?.city ||
    company?.country ||
    "غير محدد"
  );
}

function getCompanyWebsite(company) {
  return company?.website || company?.website_url || company?.url || "";
}

function getCompanyIndustry(company) {
  return (
    company?.industry ||
    company?.field ||
    company?.sector ||
    company?.business_field ||
    "غير محدد"
  );
}

function getCompanyStatus(company) {
  return (
    company?.verification_status ||
    company?.is_verified_by_admin ||
    company?.status ||
    "pending"
  );
}

function getCompanyDescription(company) {
  return (
    company?.description ||
    company?.bio ||
    company?.about ||
    "لا يوجد وصف متاح لهذه الشركة."
  );
}

function getOwner(company) {
  return company?.owner || company?.user || company?.account || null;
}

function getOwnerName(company) {
  const owner = getOwner(company);

  return (
    owner?.name ||
    company?.owner_name ||
    company?.user_name ||
    "مالك غير محدد"
  );
}

function getOwnerEmail(company) {
  const owner = getOwner(company);

  return (
    owner?.email ||
    company?.owner_email ||
    company?.user_email ||
    "لا يوجد بريد"
  );
}

function getOwnerId(company) {
  const owner = getOwner(company);

  return owner?.id ?? company?.owner_id ?? company?.user_id ?? null;
}

function getCommercialRecord(company) {
  return (
    company?.commercial_record ||
    company?.commercial_registration ||
    company?.registration_number ||
    company?.license_number ||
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

function extractCompanies(response) {
  if (Array.isArray(response?.data?.companies)) {
    return response.data.companies;
  }

  if (Array.isArray(response?.data?.data)) {
    return response.data.data;
  }

  if (Array.isArray(response?.data)) {
    return response.data;
  }

  if (Array.isArray(response?.companies)) {
    return response.companies;
  }

  return [];
}

function extractPagination(response) {
  return (
    response?.data?.pagination ||
    response?.data?.meta ||
    response?.pagination ||
    response?.meta ||
    null
  );
}

function extractCompanyDetails(response) {
  return (
    response?.data?.company ||
    response?.data?.details ||
    response?.data ||
    response?.company ||
    response
  );
}

function getStatusLabel(status) {
  const labels = {
    pending: "بانتظار التحقق",
    accepted: "مقبولة",
    verified: "موثقة",
    rejected: "مرفوضة",
  };

  return labels[status] || status || "غير محدد";
}

export default function AdminCompanyVerificationPage() {
  const [companies, setCompanies] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [selectedCompany, setSelectedCompany] = useState(null);
  const [companyDetails, setCompanyDetails] = useState(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const [actionCompany, setActionCompany] = useState(null);
  const [actionType, setActionType] = useState("");
  const [actionError, setActionError] = useState("");
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);

  const loadCompanies = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      setErrorMessage("");
      setSuccessMessage("");

      try {
        const response = await getAdminUnverifiedCompanies({
          page,
          perPage: 15,
        });

        if (!response?.status && !response?.success) {
          setCompanies([]);
          setPagination(null);
          setErrorMessage(
            response?.message || "تعذر جلب الشركات غير الموثقة."
          );
          return;
        }

        setCompanies(extractCompanies(response));
        setPagination(extractPagination(response));
      } catch (error) {
        setCompanies([]);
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
    loadCompanies();
  }, [loadCompanies]);

  const metrics = useMemo(() => {
    return {
      currentPage: pagination?.current_page ?? pagination?.currentPage ?? page,
      lastPage: pagination?.last_page ?? pagination?.lastPage ?? 1,
      total: pagination?.total ?? companies.length,
    };
  }, [companies.length, page, pagination]);

  async function openDetails(company) {
    const companyId = getCompanyId(company);

    setSelectedCompany(company);
    setCompanyDetails(null);
    setDetailsError("");
    setSuccessMessage("");

    if (!companyId) {
      setDetailsError("لا يمكن عرض التفاصيل لأن company_id غير موجود.");
      return;
    }

    setIsLoadingDetails(true);

    try {
      const response = await getAdminCompanyDetails(companyId);

      if (!response?.status && !response?.success) {
        setDetailsError(response?.message || "تعذر جلب تفاصيل الشركة.");
        return;
      }

      setCompanyDetails(extractCompanyDetails(response));
    } catch (error) {
      setDetailsError(getApiErrorMessage(error));
    } finally {
      setIsLoadingDetails(false);
    }
  }

  function closeDetails() {
    if (isSubmittingAction) {
      return;
    }

    setSelectedCompany(null);
    setCompanyDetails(null);
    setDetailsError("");
  }

  function openActionDialog(company, type) {
    setActionCompany(company);
    setActionType(type);
    setActionError("");
    setSuccessMessage("");
  }

  function closeActionDialog() {
    if (isSubmittingAction) {
      return;
    }

    setActionCompany(null);
    setActionType("");
    setActionError("");
  }

  async function handleSubmitAction() {
    const companyId = getCompanyId(actionCompany);

    if (!companyId || !actionType) {
      setActionError("لا يمكن تنفيذ العملية لأن company_id غير موجود.");
      return;
    }

    setIsSubmittingAction(true);
    setActionError("");

    try {
      const response =
        actionType === "verify"
          ? await verifyAdminCompany(companyId)
          : await rejectAdminCompany(companyId);

      if (!response?.status && !response?.success) {
        setActionError(
          response?.message ||
            (actionType === "verify"
              ? "تعذر قبول الشركة."
              : "تعذر رفض الشركة.")
        );
        return;
      }

      setSuccessMessage(
        response.message ||
          (actionType === "verify"
            ? "تم قبول الشركة بنجاح."
            : "تم رفض الشركة بنجاح.")
      );

      closeActionDialog();
      closeDetails();
      await loadCompanies(true);
    } catch (error) {
      setActionError(getApiErrorMessage(error));
    } finally {
      setIsSubmittingAction(false);
    }
  }

  if (isLoading) {
    return (
      <section className="admin-company-state-card">
        <LoaderCircle size={29} className="admin-company-spinner" />

        <div>
          <h2>جاري تحميل الشركات</h2>
          <p>يتم الآن جلب الشركات التي تنتظر تحقق الآدمن.</p>
        </div>
      </section>
    );
  }

  if (errorMessage) {
    return (
      <section className="admin-company-state-card is-error">
        <AlertCircle size={29} />

        <div>
          <h2>تعذر تحميل الشركات</h2>
          <p>{errorMessage}</p>
        </div>

        <button
          type="button"
          className="admin-company-retry-button"
          onClick={() => loadCompanies()}
        >
          إعادة المحاولة
        </button>
      </section>
    );
  }

  return (
    <section className="admin-company-page">
      <div className="admin-company-header">
        <div>
          <span className="admin-company-kicker">تحقق الشركات</span>

          <h2>الشركات بانتظار التوثيق</h2>

          <p>
            من هنا يراجع الآدمن الشركات غير الموثقة، يفتح تفاصيل الشركة،
            ثم يقبلها أو يرفضها. استخدم دائمًا Company ID وليس Owner ID.
          </p>
        </div>

        <button
          type="button"
          className="admin-company-refresh-button"
          onClick={() => loadCompanies(true)}
          disabled={isRefreshing}
        >
          {isRefreshing ? (
            <LoaderCircle size={18} className="admin-company-spinner" />
          ) : (
            <RefreshCw size={18} />
          )}

          تحديث
        </button>
      </div>

      {successMessage && (
        <div className="admin-company-success-message">
          <CheckCircle2 size={18} />
          <span>{successMessage}</span>
        </div>
      )}

      <section className="admin-company-summary-grid">
        <article>
          <Building2 size={21} />
          <span>المعروض الآن</span>
          <strong>{companies.length}</strong>
        </article>

        <article>
          <ShieldCheck size={21} />
          <span>بانتظار التحقق</span>
          <strong>{metrics.total}</strong>
        </article>

        <article>
          <RefreshCw size={21} />
          <span>الصفحة الحالية</span>
          <strong>
            {metrics.currentPage} / {metrics.lastPage}
          </strong>
        </article>
      </section>

      {companies.length === 0 ? (
        <section className="admin-company-empty-card">
          <Building2 size={34} />

          <div>
            <h3>لا توجد شركات بانتظار التحقق</h3>
            <p>كل الشركات الحالية إما موثقة أو مرفوضة.</p>
          </div>
        </section>
      ) : (
        <section className="admin-company-list-section">
          <div className="admin-company-list-heading">
            <div>
              <span>قائمة الشركات</span>
              <h3>الشركات التي تحتاج مراجعة</h3>
            </div>

            <strong>{companies.length} شركة</strong>
          </div>

          <div className="admin-company-list">
            {companies.map((company, index) => {
              const companyId = getCompanyId(company);
              const status = getCompanyStatus(company);

              return (
                <article
                  className="admin-company-card"
                  key={companyId || `${getCompanyName(company)}-${index}`}
                >
                  <div className="admin-company-card-top">
                    <div className="admin-company-profile">
                      <div className="admin-company-avatar">
                        <Building2 size={24} />
                      </div>

                      <div>
                        <span>Company ID: {companyId || "غير محدد"}</span>
                        <h4>{getCompanyName(company)}</h4>
                        <p>{getCompanyDescription(company)}</p>
                      </div>
                    </div>

                    <span className={`admin-company-status is-${status}`}>
                      {getStatusLabel(status)}
                    </span>
                  </div>

                  <div className="admin-company-info-grid">
                    <div>
                      <Mail size={17} />
                      <span>بريد الشركة</span>
                      <strong>{getCompanyEmail(company)}</strong>
                    </div>

                    <div>
                      <Phone size={17} />
                      <span>الهاتف</span>
                      <strong>{getCompanyPhone(company)}</strong>
                    </div>

                    <div>
                      <MapPin size={17} />
                      <span>الموقع</span>
                      <strong>{getCompanyLocation(company)}</strong>
                    </div>

                    <div>
                      <Building2 size={17} />
                      <span>المجال</span>
                      <strong>{getCompanyIndustry(company)}</strong>
                    </div>

                    <div>
                      <UserRound size={17} />
                      <span>مالك الحساب</span>
                      <strong>{getOwnerName(company)}</strong>
                      <small>{getOwnerEmail(company)}</small>
                    </div>

                    <div>
                      <Globe2 size={17} />
                      <span>الموقع الإلكتروني</span>
                      <strong>{getCompanyWebsite(company) || "غير محدد"}</strong>
                    </div>
                  </div>

                  <div className="admin-company-actions">
                    <button
                      type="button"
                      className="admin-company-details-button"
                      onClick={() => openDetails(company)}
                    >
                      <Eye size={17} />
                      عرض التفاصيل
                    </button>

                    <button
                      type="button"
                      className="admin-company-verify-button"
                      onClick={() => openActionDialog(company, "verify")}
                      disabled={!companyId}
                    >
                      <ShieldCheck size={17} />
                      قبول الشركة
                    </button>

                    <button
                      type="button"
                      className="admin-company-reject-button"
                      onClick={() => openActionDialog(company, "reject")}
                      disabled={!companyId}
                    >
                      <ShieldX size={17} />
                      رفض الشركة
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {metrics.lastPage > 1 && (
            <div className="admin-company-pagination-actions">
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

      {selectedCompany && (
        <div className="admin-company-dialog-overlay">
          <section
            className="admin-company-details-dialog"
            role="dialog"
            aria-modal="true"
          >
            <div className="admin-company-dialog-header">
              <div>
                <span>تفاصيل الشركة</span>
                <h3>{getCompanyName(companyDetails || selectedCompany)}</h3>
                <p>
                  راجع بيانات الشركة ومالك الحساب قبل القبول أو الرفض.
                </p>
              </div>

              <button
                type="button"
                className="admin-company-dialog-close"
                onClick={closeDetails}
                disabled={isSubmittingAction}
              >
                إغلاق
              </button>
            </div>

            {isLoadingDetails ? (
              <div className="admin-company-details-state">
                <LoaderCircle size={24} className="admin-company-spinner" />
                <span>جاري تحميل تفاصيل الشركة...</span>
              </div>
            ) : detailsError ? (
              <div className="admin-company-dialog-error">
                <AlertCircle size={18} />
                <span>{detailsError}</span>
              </div>
            ) : (
              <div className="admin-company-details-content">
                {[
                  {
                    label: "Company ID",
                    value:
                      getCompanyId(companyDetails || selectedCompany) ||
                      "غير محدد",
                  },
                  {
                    label: "اسم الشركة",
                    value: getCompanyName(companyDetails || selectedCompany),
                  },
                  {
                    label: "بريد الشركة",
                    value: getCompanyEmail(companyDetails || selectedCompany),
                  },
                  {
                    label: "هاتف الشركة",
                    value: getCompanyPhone(companyDetails || selectedCompany),
                  },
                  {
                    label: "الموقع",
                    value: getCompanyLocation(companyDetails || selectedCompany),
                  },
                  {
                    label: "المجال",
                    value: getCompanyIndustry(companyDetails || selectedCompany),
                  },
                  {
                    label: "السجل التجاري / الترخيص",
                    value: getCommercialRecord(
                      companyDetails || selectedCompany
                    ),
                  },
                  {
                    label: "الحالة",
                    value: getStatusLabel(
                      getCompanyStatus(companyDetails || selectedCompany)
                    ),
                  },
                  {
                    label: "Owner ID",
                    value:
                      getOwnerId(companyDetails || selectedCompany) ||
                      "غير محدد",
                  },
                  {
                    label: "اسم مالك الحساب",
                    value: getOwnerName(companyDetails || selectedCompany),
                  },
                  {
                    label: "بريد مالك الحساب",
                    value: getOwnerEmail(companyDetails || selectedCompany),
                  },
                  {
                    label: "تاريخ الإنشاء",
                    value: formatDateTime(
                      (companyDetails || selectedCompany)?.created_at
                    ),
                  },
                ].map((item) => (
                  <div key={item.label}>
                    <span>{item.label}</span>
                    <strong>{item.value}</strong>
                  </div>
                ))}

                <div className="admin-company-details-description">
                  <span>وصف الشركة</span>
                  <p>{getCompanyDescription(companyDetails || selectedCompany)}</p>
                </div>
              </div>
            )}

            <div className="admin-company-dialog-actions">
              <button
                type="button"
                className="admin-company-cancel-button"
                onClick={closeDetails}
                disabled={isSubmittingAction}
              >
                إغلاق
              </button>

              <button
                type="button"
                className="admin-company-verify-button"
                onClick={() =>
                  openActionDialog(companyDetails || selectedCompany, "verify")
                }
                disabled={
                  isLoadingDetails ||
                  Boolean(detailsError) ||
                  !getCompanyId(companyDetails || selectedCompany)
                }
              >
                <ShieldCheck size={17} />
                قبول الشركة
              </button>

              <button
                type="button"
                className="admin-company-reject-button"
                onClick={() =>
                  openActionDialog(companyDetails || selectedCompany, "reject")
                }
                disabled={
                  isLoadingDetails ||
                  Boolean(detailsError) ||
                  !getCompanyId(companyDetails || selectedCompany)
                }
              >
                <ShieldX size={17} />
                رفض الشركة
              </button>
            </div>
          </section>
        </div>
      )}

      {actionCompany && (
        <div className="admin-company-dialog-overlay">
          <section
            className="admin-company-action-dialog"
            role="dialog"
            aria-modal="true"
          >
            <div className="admin-company-dialog-header">
              <div>
                <span>
                  {actionType === "verify" ? "قبول شركة" : "رفض شركة"}
                </span>

                <h3>{getCompanyName(actionCompany)}</h3>

                <p>
                  {actionType === "verify"
                    ? "سيتم توثيق الشركة وتفعيل صلاحيتها لاستخدام واجهات الشركات."
                    : "سيتم رفض الشركة، وقد يتم منعها من استخدام واجهات الشركات حتى تتم مراجعة بياناتها."}
                </p>
              </div>

              <button
                type="button"
                className="admin-company-dialog-close"
                onClick={closeActionDialog}
                disabled={isSubmittingAction}
              >
                إلغاء
              </button>
            </div>

            <div className="admin-company-action-target">
              <span>الشركة المستهدفة</span>
              <strong>
                Company ID: {getCompanyId(actionCompany) || "غير محدد"}
              </strong>
              <small>Owner ID: {getOwnerId(actionCompany) || "غير محدد"}</small>
            </div>

            {actionError && (
              <div className="admin-company-dialog-error">
                <AlertCircle size={18} />
                <span>{actionError}</span>
              </div>
            )}

            <div className="admin-company-dialog-actions">
              <button
                type="button"
                className="admin-company-cancel-button"
                onClick={closeActionDialog}
                disabled={isSubmittingAction}
              >
                إلغاء
              </button>

              <button
                type="button"
                className={
                  actionType === "verify"
                    ? "admin-company-confirm-verify-button"
                    : "admin-company-confirm-reject-button"
                }
                onClick={handleSubmitAction}
                disabled={isSubmittingAction}
              >
                {isSubmittingAction ? (
                  <LoaderCircle size={18} className="admin-company-spinner" />
                ) : actionType === "verify" ? (
                  <CheckCircle2 size={18} />
                ) : (
                  <XCircle size={18} />
                )}

                {isSubmittingAction
                  ? "جاري التنفيذ..."
                  : actionType === "verify"
                    ? "تأكيد القبول"
                    : "تأكيد الرفض"}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}