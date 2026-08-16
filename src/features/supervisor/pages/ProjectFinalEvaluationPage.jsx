import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import {
  AlertCircle,
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  Eye,
  LoaderCircle,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  UsersRound,
} from "lucide-react";

import { getApiErrorMessage } from "../../../api/apiError";
import { getProjectAssignmentEvaluationSummary } from "../api/projectEvaluationsApi";
import "../projectFinalEvaluation.css";

const evaluationStatusLabels = {
  draft: "مسودة",
  submitted: "بانتظار الاعتماد",
  needs_revision: "يحتاج تعديل",
  revision_needs: "يحتاج تعديل",
  approved: "معتمد",
};

function getEvaluationStatusLabel(status) {
  return evaluationStatusLabels[status] || status || "غير محدد";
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

export default function ProjectFinalEvaluationPage() {
  const { assignmentId } = useParams();

  const [summaryData, setSummaryData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const loadSummary = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      setErrorMessage("");

      try {
        const response = await getProjectAssignmentEvaluationSummary(
          assignmentId
        );

        if (!response?.success) {
          setSummaryData(null);
          setErrorMessage(
            response?.message || "تعذر جلب ملخص تقييم المشروع."
          );
          return;
        }

        setSummaryData(response.data);
      } catch (error) {
        setSummaryData(null);
        setErrorMessage(getApiErrorMessage(error));
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [assignmentId]
  );

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  if (isLoading) {
    return (
      <section className="final-evaluation-state-card">
        <LoaderCircle size={29} className="final-evaluation-spinner" />

        <div>
          <h2>جاري تحميل التقييم النهائي</h2>
          <p>يتم الآن جلب ملخص تقييمات طلاب المشروع من الخادم.</p>
        </div>
      </section>
    );
  }

  if (errorMessage) {
    return (
      <section className="final-evaluation-state-card is-error">
        <AlertCircle size={29} />

        <div>
          <h2>تعذر تحميل التقييم النهائي</h2>
          <p>{errorMessage}</p>
        </div>

        <button
          type="button"
          className="final-evaluation-retry-button"
          onClick={() => loadSummary()}
        >
          إعادة المحاولة
        </button>
      </section>
    );
  }

  if (!summaryData) {
    return null;
  }

  const project = summaryData.project || {};
  const summary = summaryData.summary || {};
  const evaluations = Array.isArray(summaryData.evaluations)
    ? summaryData.evaluations
    : [];

  return (
    <section className="project-final-evaluation-page">
      <div className="final-evaluation-header">
        <div>
          <Link
            to={`/supervisor/projects/${assignmentId}`}
            className="final-evaluation-back-link"
          >
            <ArrowRight size={18} />
            العودة إلى تفاصيل المشروع
          </Link>

          <span className="final-evaluation-kicker">
            المشروع رقم #{assignmentId}
          </span>

          <h2>التقييم النهائي للمشروع</h2>

          <p>
            هذا الملخص مبني على بيانات الباكند مباشرة، ويعرض متوسط
            تقييمات الطلاب وحالاتها وقائمة التقييمات المرتبطة بالمشروع.
          </p>
        </div>

        <button
          type="button"
          className="final-evaluation-refresh-button"
          onClick={() => loadSummary(true)}
          disabled={isRefreshing}
        >
          {isRefreshing ? (
            <LoaderCircle
              size={18}
              className="final-evaluation-spinner"
            />
          ) : (
            <RefreshCw size={18} />
          )}

          تحديث
        </button>
      </div>

      <section className="final-evaluation-hero">
        <div className="final-evaluation-average-box">
          <span>متوسط الدرجة النهائية</span>
          <strong>{summary.average_final_grade || "0.00"}</strong>
          <small>من 100</small>
        </div>

        <div className="final-evaluation-project-info">
          <span>بيانات المشروع</span>
          <h3>{project.title || "مشروع غير محدد"}</h3>

          <p>
            الحالة: <strong>{project.status || "غير محددة"}</strong> ·
            نسبة الإنجاز:{" "}
            <strong>{project.progress_percentage || 0}%</strong>
          </p>
        </div>
      </section>

      <section className="final-evaluation-summary-grid">
        <article>
          <UsersRound size={21} />
          <span>عدد الطلاب</span>
          <strong>{summary.students_count || 0}</strong>
        </article>

        <article>
          <Award size={21} />
          <span>طلاب تم تقييمهم</span>
          <strong>{summary.evaluated_students_count || 0}</strong>
        </article>

        <article>
          <TrendingUp size={21} />
          <span>أعلى درجة</span>
          <strong>{summary.highest_final_grade || "0.00"}</strong>
        </article>

        <article>
          <TrendingDown size={21} />
          <span>أقل درجة</span>
          <strong>{summary.lowest_final_grade || "0.00"}</strong>
        </article>
      </section>

      <section className="final-evaluation-status-grid">
        <article>
          <CheckCircle2 size={20} />
          <span>معتمدة</span>
          <strong>{summary.approved_evaluations_count || 0}</strong>
        </article>

        <article>
          <BarChart3 size={20} />
          <span>بانتظار الاعتماد</span>
          <strong>{summary.submitted_evaluations_count || 0}</strong>
        </article>

        <article>
          <AlertCircle size={20} />
          <span>تحتاج تعديل</span>
          <strong>{summary.needs_revision_evaluations_count || 0}</strong>
        </article>

        <article>
          <Award size={20} />
          <span>مسودات</span>
          <strong>{summary.draft_evaluations_count || 0}</strong>
        </article>
      </section>

      {evaluations.length === 0 ? (
        <section className="final-evaluation-empty-card">
          <Award size={30} />

          <div>
            <h3>لا توجد تقييمات حتى الآن</h3>
            <p>
              عند تقييم الطلاب، ستظهر نتائجهم هنا ضمن التقييم النهائي
              للمشروع.
            </p>
          </div>
        </section>
      ) : (
        <section className="final-evaluation-list-section">
          <div className="final-evaluation-list-heading">
            <div>
              <span>قائمة التقييمات</span>
              <h3>تقييمات الطلاب</h3>
            </div>

            <strong>{evaluations.length} تقييم</strong>
          </div>

          <div className="final-evaluation-list">
            {evaluations.map((evaluation) => (
              <article
                className="final-evaluation-card"
                key={evaluation.id}
              >
                <div>
                  <span>تقييم رقم #{evaluation.id}</span>
                  <h4>{evaluation.student?.name || "طالب غير محدد"}</h4>
                  <p>{evaluation.student?.email || "لا يوجد بريد"}</p>
                </div>

                <div className="final-evaluation-card-grade">
                  <span>الدرجة</span>
                  <strong>
                    {evaluation.final_grade ||
                      evaluation.total_score ||
                      "0.00"}
                  </strong>
                </div>

                <div className="final-evaluation-card-meta">
                  <span>
                    {getEvaluationStatusLabel(evaluation.status)}
                  </span>
                  <small>{formatDateTime(evaluation.evaluated_at)}</small>
                </div>

                <Link
                  to={`/supervisor/evaluations/${evaluation.id}`}
                  className="final-evaluation-details-link"
                >
                  <Eye size={16} />
                  عرض التفاصيل
                </Link>
              </article>
            ))}
          </div>
        </section>
      )}
    </section>
  );
}