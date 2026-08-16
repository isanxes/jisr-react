import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  GraduationCap,
  LoaderCircle,
  MapPin,
  RefreshCw,
  Search,
  UsersRound,
} from "lucide-react";

import { getApiErrorMessage } from "../../../api/apiError";
import { getAdminOpportunities } from "../api/adminApi";
import "../adminOpportunities.css";

const statusFilterOptions = [
  { value: "", label: "كل الحالات" },
  { value: "draft", label: "مسودة" },
  { value: "published", label: "منشورة" },
  { value: "closed", label: "مغلقة" },
];

const typeFilterOptions = [
  { value: "", label: "كل الأنواع" },
  { value: "internship", label: "تدريب" },
  { value: "job", label: "وظيفة" },
];

const statusLabels = {
  draft: "مسودة",
  published: "منشورة",
  closed: "مغلقة",
};

const typeLabels = {
  internship: "تدريب",
  job: "وظيفة",
};

function getOpportunityId(opportunity) {
  return (
    opportunity?.id ??
    opportunity?.id_Resource ??
    opportunity?.id_resource ??
    opportunity?.resource_id ??
    "غير محدد"
  );
}

function getCompanyName(opportunity) {
  return (
    opportunity?.company?.name ||
    opportunity?.company?.company_name ||
    opportunity?.company_name ||
    "شركة غير محددة"
  );
}

function getCompanyId(opportunity) {
  return (
    opportunity?.company?.id ??
    opportunity?.company?.id_Company ??
    opportunity?.company?.id_company ??
    opportunity?.company_id ??
    null
  );
}

function getStatusLabel(status) {
  return statusLabels[status] || status || "غير محدد";
}

function getTypeLabel(type) {
  return typeLabels[type] || type || "غير محدد";
}

function getTypeIcon(type) {
  if (type === "job") {
    return BriefcaseBusiness;
  }

  return GraduationCap;
}

function getApplicationsCount(opportunity) {
  return (
    opportunity?.applications_count ??
    opportunity?.applicationsCount ??
    opportunity?.applications?.length ??
    0
  );
}

function formatDate(value) {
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
  }).format(date);
}

function formatMoneyRange(min, max) {
  if (!min && !max) {
    return "غير محدد";
  }

  if (min && max) {
    return `${min} - ${max}`;
  }

  return min || max;
}

function extractOpportunities(response) {
  if (Array.isArray(response?.data?.opportunities)) {
    return response.data.opportunities;
  }

  if (Array.isArray(response?.data)) {
    return response.data;
  }

  if (Array.isArray(response?.opportunities)) {
    return response.opportunities;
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

export default function AdminOpportunitiesPage() {
  const [opportunities, setOpportunities] = useState([]);
  const [pagination, setPagination] = useState(null);

  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const loadOpportunities = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      setErrorMessage("");

      try {
        const response = await getAdminOpportunities({
          status: selectedStatus,
          type: selectedType,
          search: appliedSearch,
          page,
          perPage: 15,
        });

        if (!response?.status && !response?.success) {
          setOpportunities([]);
          setPagination(null);
          setErrorMessage(response?.message || "تعذر جلب الفرص.");
          return;
        }

        setOpportunities(extractOpportunities(response));
        setPagination(extractPagination(response));
      } catch (error) {
        setOpportunities([]);
        setPagination(null);
        setErrorMessage(getApiErrorMessage(error));
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [appliedSearch, page, selectedStatus, selectedType]
  );

  useEffect(() => {
    loadOpportunities();
  }, [loadOpportunities]);

  const metrics = useMemo(() => {
    const draft = opportunities.filter(
      (opportunity) => opportunity.status === "draft"
    ).length;

    const published = opportunities.filter(
      (opportunity) => opportunity.status === "published"
    ).length;

    const jobs = opportunities.filter(
      (opportunity) => opportunity.type === "job"
    ).length;

    const internships = opportunities.filter(
      (opportunity) => opportunity.type === "internship"
    ).length;

    return {
      draft,
      published,
      jobs,
      internships,
      currentPage: pagination?.current_page ?? pagination?.currentPage ?? page,
      lastPage: pagination?.last_page ?? pagination?.lastPage ?? 1,
      total: pagination?.total ?? opportunities.length,
    };
  }, [opportunities, page, pagination]);

  function handleSearchSubmit(event) {
    event.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput.trim());
  }

  function handleClearFilters() {
    setSelectedStatus("");
    setSelectedType("");
    setSearchInput("");
    setAppliedSearch("");
    setPage(1);
  }

  if (isLoading) {
    return (
      <section className="admin-opportunities-state-card">
        <LoaderCircle
          size={29}
          className="admin-opportunities-spinner"
        />

        <div>
          <h2>جاري تحميل الفرص</h2>
          <p>يتم الآن جلب فرص الشركات من لوحة الآدمن.</p>
        </div>
      </section>
    );
  }

  if (errorMessage) {
    return (
      <section className="admin-opportunities-state-card is-error">
        <AlertCircle size={29} />

        <div>
          <h2>تعذر تحميل الفرص</h2>
          <p>{errorMessage}</p>
        </div>

        <button
          type="button"
          className="admin-opportunities-retry-button"
          onClick={() => loadOpportunities()}
        >
          إعادة المحاولة
        </button>
      </section>
    );
  }

  return (
    <section className="admin-opportunities-page">
      <div className="admin-opportunities-header">
        <div>
          <span className="admin-opportunities-kicker">إدارة الفرص</span>

          <h2>فرص العمل والتدريب</h2>

          <p>
            من هنا يستطيع الآدمن عرض كل الفرص الموجودة في النظام، مع
            فلترة حسب الحالة والنوع والبحث النصي.
          </p>
        </div>

        <button
          type="button"
          className="admin-opportunities-refresh-button"
          onClick={() => loadOpportunities(true)}
          disabled={isRefreshing}
        >
          {isRefreshing ? (
            <LoaderCircle
              size={18}
              className="admin-opportunities-spinner"
            />
          ) : (
            <RefreshCw size={18} />
          )}

          تحديث
        </button>
      </div>

      <section className="admin-opportunities-toolbar">
        <div className="admin-opportunities-filters">
          <label>
            <span>الحالة</span>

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

          <label>
            <span>النوع</span>

            <select
              value={selectedType}
              onChange={(event) => {
                setSelectedType(event.target.value);
                setPage(1);
              }}
            >
              {typeFilterOptions.map((option) => (
                <option key={option.value || "all-type"} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <form
            className="admin-opportunities-search-form"
            onSubmit={handleSearchSubmit}
          >
            <label>
              <span>بحث</span>

              <div className="admin-opportunities-search-input">
                <Search size={17} />

                <input
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="ابحث بعنوان الفرصة أو الشركة..."
                />
              </div>
            </label>

            <button type="submit">بحث</button>
          </form>
        </div>

        <button
          type="button"
          className="admin-opportunities-clear-button"
          onClick={handleClearFilters}
        >
          تصفير الفلاتر
        </button>
      </section>

      <section className="admin-opportunities-summary-grid">
        <article>
          <BriefcaseBusiness size={21} />
          <span>المعروض الآن</span>
          <strong>{opportunities.length}</strong>
        </article>

        <article>
          <CheckCircle2 size={21} />
          <span>منشورة</span>
          <strong>{metrics.published}</strong>
        </article>

        <article>
          <AlertCircle size={21} />
          <span>مسودات</span>
          <strong>{metrics.draft}</strong>
        </article>

        <article>
          <UsersRound size={21} />
          <span>الإجمالي</span>
          <strong>{metrics.total}</strong>
        </article>
      </section>

      <section className="admin-opportunities-result-meta">
        <span>
          الصفحة {metrics.currentPage} من {metrics.lastPage}
        </span>

        <span>
          النوع الحالي:{" "}
          {typeFilterOptions.find((option) => option.value === selectedType)
            ?.label || "كل الأنواع"}
        </span>

        <span>
          الحالة الحالية:{" "}
          {statusFilterOptions.find(
            (option) => option.value === selectedStatus
          )?.label || "كل الحالات"}
        </span>
      </section>

      {opportunities.length === 0 ? (
        <section className="admin-opportunities-empty-card">
          <BriefcaseBusiness size={34} />

          <div>
            <h3>لا توجد فرص مطابقة</h3>
            <p>غيّر الفلاتر أو امسح البحث ثم أعد المحاولة.</p>
          </div>
        </section>
      ) : (
        <section className="admin-opportunities-list-section">
          <div className="admin-opportunities-list-heading">
            <div>
              <span>قائمة الفرص</span>
              <h3>الفرص المطابقة للفلاتر</h3>
            </div>

            <strong>{opportunities.length} فرصة</strong>
          </div>

          <div className="admin-opportunities-list">
            {opportunities.map((opportunity) => {
              const TypeIcon = getTypeIcon(opportunity.type);
              const opportunityId = getOpportunityId(opportunity);
              const companyId = getCompanyId(opportunity);

              return (
                <article
                  className="admin-opportunity-card"
                  key={`${opportunityId}-${opportunity.title}`}
                >
                  <div className="admin-opportunity-top">
                    <div className="admin-opportunity-title-area">
                      <div className="admin-opportunity-icon">
                        <TypeIcon size={22} />
                      </div>

                      <div>
                        <span>فرصة رقم #{opportunityId}</span>
                        <h4>{opportunity.title || "فرصة بدون عنوان"}</h4>
                        <p>
                          {opportunity.description ||
                            "لا يوجد وصف متاح لهذه الفرصة."}
                        </p>
                      </div>
                    </div>

                    <div className="admin-opportunity-badges">
                      <span
                        className={`admin-opportunity-status is-${
                          opportunity.status || "unknown"
                        }`}
                      >
                        {getStatusLabel(opportunity.status)}
                      </span>

                      <span className="admin-opportunity-type">
                        {getTypeLabel(opportunity.type)}
                      </span>
                    </div>
                  </div>

                  <div className="admin-opportunity-info-grid">
                    <div>
                      <Building2 size={17} />
                      <span>الشركة</span>
                      <strong>{getCompanyName(opportunity)}</strong>
                      {companyId && <small>Company ID: {companyId}</small>}
                    </div>

                    <div>
                      <MapPin size={17} />
                      <span>الموقع</span>
                      <strong>{opportunity.location || "غير محدد"}</strong>
                    </div>

                    <div>
                      <CircleDollarSign size={17} />
                      <span>الراتب</span>
                      <strong>
                        {formatMoneyRange(
                          opportunity.salary_min,
                          opportunity.salary_max
                        )}
                      </strong>
                    </div>

                    <div>
                      <CalendarDays size={17} />
                      <span>الموعد النهائي</span>
                      <strong>{formatDate(opportunity.deadline)}</strong>
                    </div>

                    <div>
                      <UsersRound size={17} />
                      <span>عدد المتقدمين</span>
                      <strong>{getApplicationsCount(opportunity)}</strong>
                    </div>

                    <div>
                      <CalendarDays size={17} />
                      <span>تاريخ النشر</span>
                      <strong>{formatDate(opportunity.posted_at)}</strong>
                    </div>
                  </div>

                  {Array.isArray(opportunity.skills) &&
                    opportunity.skills.length > 0 && (
                      <div className="admin-opportunity-skills">
                        <span>المهارات المطلوبة</span>

                        <div>
                          {opportunity.skills.slice(0, 8).map((skill) => (
                            <strong
                              key={
                                skill.id ??
                                skill.id_Skill ??
                                skill.name ??
                                Math.random()
                              }
                            >
                              {skill.name || "Skill"}
                            </strong>
                          ))}
                        </div>
                      </div>
                    )}
                </article>
              );
            })}
          </div>

          {metrics.lastPage > 1 && (
            <div className="admin-opportunities-pagination-actions">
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