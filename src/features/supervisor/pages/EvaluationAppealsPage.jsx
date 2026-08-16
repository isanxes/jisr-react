import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  AlertCircle,
  CalendarDays,
  Eye,
  FileWarning,
  LoaderCircle,
  RefreshCw,
  UserRound,
} from "lucide-react";

import { getApiErrorMessage } from "../../../api/apiError";
import { getEvaluationAppeals } from "../api/evaluationAppealsApi";
import "../evaluationAppeals.css";

const appealStatusLabels = {
  pending: "بانتظار المراجعة",
  accepted: "مقبول",
  rejected: "مرفوض",
  cancelled: "ملغى",
};

const filterOptions = [
  {
    value: "pending",
    label: "بانتظار المراجعة",
  },
  {
    value: "accepted",
    label: "مقبولة",
  },
  {
    value: "rejected",
    label: "مرفوضة",
  },
  {
    value: "cancelled",
    label: "ملغاة",
  },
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

function getAppealStatusLabel(status) {
  return appealStatusLabels[status] || status || "غير محدد";
}

function getStatusClassName(status) {
  return `appeal-status-${String(status || "unknown").replaceAll(
    "_",
    "-"
  )}`;
}

export default function EvaluationAppealsPage() {
  const [appeals, setAppeals] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState("pending");
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const loadAppeals = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      setErrorMessage("");

      try {
        const response = await getEvaluationAppeals({
          status: selectedStatus,
          perPage: 15,
        });

        if (!response?.success) {
          setAppeals([]);
          setPagination(null);
          setErrorMessage(
            response?.message || "تعذر جلب اعتراضات التقييم."
          );
          return;
        }

        setAppeals(
          Array.isArray(response.data?.appeals)
            ? response.data.appeals
            : []
        );

        setPagination(response.data?.pagination || null);
      } catch (error) {
        setAppeals([]);
        setPagination(null);
        setErrorMessage(getApiErrorMessage(error));
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [selectedStatus]
  );

  useEffect(() => {
    loadAppeals();
  }, [loadAppeals]);

  const metrics = useMemo(() => {
    return {
      total: pagination?.total ?? appeals.length,
      currentPage: pagination?.current_page ?? 1,
      lastPage: pagination?.last_page ?? 1,
    };
  }, [appeals.length, pagination]);

  if (isLoading) {
    return (
      <section className="evaluation-appeals-state-card">
        <LoaderCircle size={29} className="evaluation-appeals-spinner" />

        <div>
          <h2>جاري تحميل اعتراضات التقييم</h2>
          <p>يتم الآن جلب اعتراضات الطلاب ضمن اختصاص المشرف الرئيسي.</p>
        </div>
      </section>
    );
  }

  if (errorMessage) {
    return (
      <section className="evaluation-appeals-state-card is-error">
        <AlertCircle size={29} />

        <div>
          <h2>تعذر تحميل اعتراضات التقييم</h2>
          <p>{errorMessage}</p>
        </div>

        <button
          type="button"
          className="evaluation-appeals-retry-button"
          onClick={() => loadAppeals()}
        >
          إعادة المحاولة
        </button>
      </section>
    );
  }

  return (
    <section className="evaluation-appeals-page">
      <div className="evaluation-appeals-header">
        <div>
          <span className="evaluation-appeals-kicker">
            مراجعة اعتراضات الطلاب
          </span>

          <h2>اعتراضات التقييم</h2>

          <p>
            تظهر هنا اعتراضات الطلاب على تقييمات المشاريع ضمن اختصاص
            المشرف الرئيسي. افتح تفاصيل الاعتراض لمراجعة النسخة الحالية
            ونسخة التقييم وقت الاعتراض.
          </p>
        </div>

        <button
          type="button"
          className="evaluation-appeals-refresh-button"
          onClick={() => loadAppeals(true)}
          disabled={isRefreshing}
        >
          {isRefreshing ? (
            <LoaderCircle
              size={18}
              className="evaluation-appeals-spinner"
            />
          ) : (
            <RefreshCw size={18} />
          )}

          تحديث
        </button>
      </div>

      <section className="evaluation-appeals-toolbar">
        <div>
          <span>فلترة حسب الحالة</span>

          <select
            value={selectedStatus}
            onChange={(event) => setSelectedStatus(event.target.value)}
          >
            {filterOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="evaluation-appeals-pagination-summary">
          الصفحة {metrics.currentPage} من {metrics.lastPage} · الإجمالي{" "}
          {metrics.total}
        </div>
      </section>

      {appeals.length === 0 ? (
        <section className="evaluation-appeals-empty-card">
          <FileWarning size={31} />

          <div>
            <h3>لا توجد اعتراضات بهذه الحالة</h3>

            <p>
              عند تقديم الطلاب لاعتراضات ضمن اختصاصك، ستظهر هنا حسب
              الفلتر المختار.
            </p>
          </div>
        </section>
      ) : (
        <section className="evaluation-appeals-list-section">
          <div className="evaluation-appeals-list-heading">
            <div>
              <span>قائمة الاعتراضات</span>
              <h3>الاعتراضات المطابقة للفلتر</h3>
            </div>

            <strong>{appeals.length} اعتراض</strong>
          </div>

          <div className="evaluation-appeals-list">
            {appeals.map((appeal) => (
              <article className="evaluation-appeal-card" key={appeal.id}>
                <div className="evaluation-appeal-card-top">
                  <div className="evaluation-appeal-student">
                    <div className="evaluation-appeal-avatar">
                      <UserRound size={21} />
                    </div>

                    <div>
                      <span>اعتراض رقم #{appeal.id}</span>
                      <h4>{appeal.student?.name || "طالب غير معروف"}</h4>
                      <p>{appeal.student?.email || "لا يوجد بريد"}</p>
                    </div>
                  </div>

                  <span
                    className={[
                      "evaluation-appeal-status-badge",
                      getStatusClassName(appeal.status),
                    ].join(" ")}
                  >
                    {getAppealStatusLabel(appeal.status)}
                  </span>
                </div>

                <div className="evaluation-appeal-reason">
                  <span>سبب الاعتراض</span>
                  <p>{appeal.reason || "لا يوجد سبب مكتوب."}</p>
                </div>

                <div className="evaluation-appeal-info-grid">
                  <div>
                    <span>رقم التقييم</span>
                    <strong>#{appeal.project_evaluation_id}</strong>
                  </div>

                  <div>
                    <span>درجة التقييم</span>
                    <strong>
                      {appeal.evaluation?.final_grade ||
                        appeal.evaluation?.total_score ||
                        "غير محددة"}
                    </strong>
                  </div>

                  <div>
                    <span>المشرف الأصلي</span>
                    <strong>
                      {appeal.evaluation?.supervisor?.name || "غير محدد"}
                    </strong>
                  </div>

                  <div>
                    <CalendarDays size={16} />
                    <span>تاريخ الاعتراض</span>
                    <strong>{formatDateTime(appeal.created_at)}</strong>
                  </div>
                </div>

                <div className="evaluation-appeal-card-footer">
                  <Link
                    to={`/supervisor/evaluation-appeals/${appeal.id}`}
                    className="evaluation-appeal-details-link"
                  >
                    <Eye size={17} />
                    عرض التفاصيل
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </section>
  );
}