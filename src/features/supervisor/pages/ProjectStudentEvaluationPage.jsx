import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  FileImage,
  Link2,
  LoaderCircle,
  Save,
  UserRound,
} from "lucide-react";

import { getApiErrorMessage } from "../../../api/apiError";
import { getActiveProjectStudents } from "../api/projectTeamApi";
import { submitProjectStudentEvaluation } from "../api/projectEvaluationsApi";
import "../projectStudentEvaluation.css";

const criteria = [
  {
    evaluationCriteriaId: 1,
    name: "Code Quality",
    arabicName: "جودة الكود",
    description: "Clean, readable, maintainable code.",
    maxScore: 5,
    weight: 40,
  },
  {
    evaluationCriteriaId: 2,
    name: "Task Completion",
    arabicName: "إنجاز المهام",
    description: "Completeness and correctness of delivered tasks.",
    maxScore: 5,
    weight: 30,
  },
  {
    evaluationCriteriaId: 3,
    name: "Communication & Commitment",
    arabicName: "التواصل والالتزام",
    description: "Responsiveness, clarity, and commitment to delivery.",
    maxScore: 5,
    weight: 30,
  },
];

function buildInitialItems() {
  return criteria.map((criterion) => ({
    evaluationCriteriaId: criterion.evaluationCriteriaId,
    score: "",
    evidence: "",
    comment: "",
    evidenceUrlsText: "",
    evidenceImages: [],
  }));
}

function getStudentName(students, studentId) {
  const student = students.find(
    (currentStudent) =>
      String(currentStudent.student_id) === String(studentId)
  );

  return student?.name || `طالب رقم ${studentId}`;
}

function getStudentEmail(students, studentId) {
  const student = students.find(
    (currentStudent) =>
      String(currentStudent.student_id) === String(studentId)
  );

  return student?.email || "غير محدد";
}

export default function ProjectStudentEvaluationPage() {
  const { assignmentId, studentId } = useParams();

  const [students, setStudents] = useState([]);
  const [generalComment, setGeneralComment] = useState("");
  const [items, setItems] = useState(buildInitialItems);
  const [isLoadingStudent, setIsLoadingStudent] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successData, setSuccessData] = useState(null);

  const loadStudentContext = useCallback(async () => {
    setIsLoadingStudent(true);
    setErrorMessage("");

    try {
      const response = await getActiveProjectStudents(assignmentId);

      if (!response?.success) {
        setStudents([]);
        setErrorMessage(
          response?.message || "تعذر جلب بيانات طلاب المشروع."
        );
        return;
      }

      setStudents(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      setStudents([]);
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setIsLoadingStudent(false);
    }
  }, [assignmentId]);

  useEffect(() => {
    loadStudentContext();
  }, [loadStudentContext]);

  const studentName = useMemo(
    () => getStudentName(students, studentId),
    [students, studentId]
  );

  const studentEmail = useMemo(
    () => getStudentEmail(students, studentId),
    [students, studentId]
  );

  const totalWeightedScore = useMemo(() => {
    let total = 0;

    items.forEach((item, index) => {
      const score = Number(item.score);
      const criterion = criteria[index];

      if (!Number.isNaN(score)) {
        total += (score / criterion.maxScore) * criterion.weight;
      }
    });

    return Math.round(total * 100) / 100;
  }, [items]);

  function updateItem(index, field, value) {
    setItems((currentItems) =>
      currentItems.map((item, currentIndex) =>
        currentIndex === index
          ? {
              ...item,
              [field]: value,
            }
          : item
      )
    );
  }

  function handleImagesChange(index, files) {
    updateItem(index, "evidenceImages", Array.from(files || []));
  }

  function validateForm() {
    if (!generalComment.trim()) {
      return "اكتب تعليقًا عامًا على تقييم الطالب.";
    }

    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      const criterion = criteria[index];
      const score = Number(item.score);

      if (!item.score) {
        return `أدخل علامة معيار ${criterion.arabicName}.`;
      }

      if (
        Number.isNaN(score) ||
        score < 0 ||
        score > criterion.maxScore
      ) {
        return `علامة معيار ${criterion.arabicName} يجب أن تكون بين 0 و ${criterion.maxScore}.`;
      }

      if (!item.evidence.trim()) {
        return `أدخل دليل التقييم لمعيار ${criterion.arabicName}.`;
      }

      if (!item.comment.trim()) {
        return `أدخل تعليقًا لمعيار ${criterion.arabicName}.`;
      }
    }

    return "";
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const validationError = validateForm();

    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const preparedItems = items.map((item) => ({
        evaluationCriteriaId: item.evaluationCriteriaId,
        score: item.score,
        evidence: item.evidence,
        comment: item.comment,
        evidenceUrls: item.evidenceUrlsText
          .split("\n")
          .map((url) => url.trim())
          .filter(Boolean),
        evidenceImages: item.evidenceImages,
      }));

      const response = await submitProjectStudentEvaluation(
        assignmentId,
        studentId,
        {
          generalComment,
          items: preparedItems,
        }
      );

      if (!response?.success) {
        setErrorMessage(
          response?.message || "تعذر إرسال تقييم الطالب."
        );
        return;
      }

      setSuccessData(response.data);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoadingStudent) {
    return (
      <section className="student-evaluation-state-card">
        <LoaderCircle size={29} className="student-evaluation-spinner" />

        <div>
          <h2>جاري تجهيز نموذج التقييم</h2>
          <p>يتم الآن جلب بيانات الطالب المقبول ضمن المشروع.</p>
        </div>
      </section>
    );
  }

  if (successData) {
    return (
      <section className="student-evaluation-success-card">
        <div className="student-evaluation-success-icon">
          <CheckCircle2 size={32} />
        </div>

        <div>
          <span>تم إرسال التقييم بنجاح</span>

          <h2>
            الدرجة النهائية: {successData.final_grade || successData.total_score}
          </h2>

          <p>
            تم حفظ تقييم الطالب بحالة{" "}
            <strong>{successData.status}</strong>. يمكنك العودة إلى
            تفاصيل المشروع أو مراجعة الطلاب المقبولين.
          </p>
        </div>

        <div className="student-evaluation-success-actions">
          <Link
            to={`/supervisor/projects/${assignmentId}`}
            className="student-evaluation-primary-link"
          >
            العودة إلى تفاصيل المشروع
          </Link>

          <Link
            to={`/supervisor/projects/${assignmentId}/students`}
            className="student-evaluation-secondary-link"
          >
            الطلاب المقبولون
          </Link>
          <Link
  to={`/supervisor/evaluations/${successData.id}`}
  className="student-evaluation-primary-link"
>
  عرض نتيجة التقييم
</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="project-student-evaluation-page">
      <div className="student-evaluation-header">
        <div>
          <Link
            to={`/supervisor/projects/${assignmentId}/students`}
            className="student-evaluation-back-link"
          >
            <ArrowRight size={18} />
            العودة إلى الطلاب المقبولين
          </Link>

          <span className="student-evaluation-kicker">
            المشروع رقم #{assignmentId} · الطالب رقم #{studentId}
          </span>

          <h2>تقييم الطالب</h2>

          <p>
            قيّم الطالب بناءً على جودة التنفيذ، اكتمال المهام،
            والتواصل والالتزام، مع إرفاق الأدلة والروابط والصور.
          </p>
        </div>

        <div className="student-evaluation-student-card">
          <UserRound size={22} />

          <div>
            <span>الطالب</span>
            <strong>{studentName}</strong>
            <small>{studentEmail}</small>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="student-evaluation-inline-error">
          <AlertCircle size={18} />
          <span>{errorMessage}</span>
        </div>
      )}

      <form className="student-evaluation-form" onSubmit={handleSubmit}>
        <section className="student-evaluation-general-card">
          <div className="student-evaluation-card-heading">
            <Award size={22} />

            <div>
              <h3>التعليق العام</h3>
              <p>
                هذا التعليق يصف أداء الطالب بشكل عام في المشروع.
              </p>
            </div>
          </div>

          <textarea
            value={generalComment}
            onChange={(event) =>
              setGeneralComment(event.target.value)
            }
            placeholder="مثال: الطالب أنجز المشروع بشكل جيد مع بنية كود واضحة، مع وجود بعض الملاحظات البسيطة على التوثيق."
            rows="5"
            disabled={isSubmitting}
          />
        </section>

        <section className="student-evaluation-score-summary">
          <span>النتيجة المحسوبة مبدئيًا</span>
          <strong>{totalWeightedScore} / 100</strong>
        </section>

        {criteria.map((criterion, index) => {
          const item = items[index];

          return (
            <section
              className="student-evaluation-criterion-card"
              key={criterion.evaluationCriteriaId}
            >
              <div className="student-evaluation-criterion-header">
                <div>
                  <span>
                    معيار رقم #{criterion.evaluationCriteriaId}
                  </span>

                  <h3>{criterion.arabicName}</h3>

                  <p>
                    {criterion.name} — {criterion.description}
                  </p>
                </div>

                <div className="student-evaluation-weight-badge">
                  وزن {criterion.weight}%
                </div>
              </div>

              <div className="student-evaluation-grid">
                <label className="student-evaluation-field">
                  <span>العلامة من {criterion.maxScore} *</span>

                  <input
                    type="number"
                    min="0"
                    max={criterion.maxScore}
                    step="0.25"
                    value={item.score}
                    onChange={(event) =>
                      updateItem(index, "score", event.target.value)
                    }
                    placeholder="مثال: 4"
                    disabled={isSubmitting}
                  />
                </label>

                <label className="student-evaluation-field student-evaluation-field-full">
                  <span>الدليل النصي *</span>

                  <textarea
                    value={item.evidence}
                    onChange={(event) =>
                      updateItem(index, "evidence", event.target.value)
                    }
                    placeholder="اكتب الدليل الذي اعتمدت عليه في هذا المعيار."
                    rows="4"
                    disabled={isSubmitting}
                  />
                </label>

                <label className="student-evaluation-field student-evaluation-field-full">
                  <span>تعليق المشرف على هذا المعيار *</span>

                  <textarea
                    value={item.comment}
                    onChange={(event) =>
                      updateItem(index, "comment", event.target.value)
                    }
                    placeholder="اكتب تعليقًا واضحًا يشرح سبب العلامة."
                    rows="4"
                    disabled={isSubmitting}
                  />
                </label>

                <label className="student-evaluation-field student-evaluation-field-full">
                  <span>
                    <Link2 size={16} />
                    روابط الأدلة
                  </span>

                  <textarea
                    value={item.evidenceUrlsText}
                    onChange={(event) =>
                      updateItem(
                        index,
                        "evidenceUrlsText",
                        event.target.value
                      )
                    }
                    placeholder={
                      "ضع كل رابط في سطر مستقل\nhttps://github.com/example/project/pull/15"
                    }
                    rows="3"
                    disabled={isSubmitting}
                  />
                </label>

                <label className="student-evaluation-field student-evaluation-field-full">
                  <span>
                    <FileImage size={16} />
                    صور الأدلة
                  </span>

                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(event) =>
                      handleImagesChange(index, event.target.files)
                    }
                    disabled={isSubmitting}
                  />

                  {item.evidenceImages.length > 0 && (
                    <small>
                      تم اختيار {item.evidenceImages.length} صورة.
                    </small>
                  )}
                </label>
              </div>
            </section>
          );
        })}

        <div className="student-evaluation-submit-bar">
          <p>
            سيتم إرسال التقييم كـ FormData متوافق مع مفاتيح Postman:
            <br />
            <code>items[0][score]</code> و{" "}
            <code>items[0][evidence_images][]</code>
          </p>

          <button
            type="submit"
            className="student-evaluation-submit-button"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <LoaderCircle
                size={18}
                className="student-evaluation-spinner"
              />
            ) : (
              <Save size={18} />
            )}

            {isSubmitting
              ? "جاري إرسال التقييم..."
              : "إرسال تقييم الطالب"}
          </button>
        </div>
      </form>
    </section>
  );
}