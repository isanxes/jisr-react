import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  LoaderCircle,
  RefreshCw,
  UserCheck,
  UserRound,
  UsersRound,
} from "lucide-react";

import { getApiErrorMessage } from "../../../api/apiError";
import { assignStudentToTask } from "../api/assignmentTasksApi";
import { getActiveProjectStudents } from "../api/projectTeamApi";
import "../assignStudentToTask.css";

function getRoleLabel(role) {
  if (typeof role !== "string" || !role.trim()) {
    return "بدون دور محدد";
  }

  return role.trim();
}

export default function AssignStudentToTaskPage() {
  const { assignmentId, assignmentTaskId } = useParams();
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [isLoadingStudents, setIsLoadingStudents] = useState(true);
  const [isAssigning, setIsAssigning] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successData, setSuccessData] = useState(null);

  const loadActiveStudents = useCallback(async () => {
    setIsLoadingStudents(true);
    setErrorMessage("");

    try {
      const response = await getActiveProjectStudents(assignmentId);

      if (!response?.success) {
        setStudents([]);
        setErrorMessage(
          response?.message || "تعذر جلب الطلاب المقبولين."
        );
        return;
      }

      const activeStudents = Array.isArray(response.data)
        ? response.data.filter((student) => student.status === "active")
        : [];

      setStudents(activeStudents);
    } catch (error) {
      setStudents([]);
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setIsLoadingStudents(false);
    }
  }, [assignmentId]);

  useEffect(() => {
    loadActiveStudents();
  }, [loadActiveStudents]);

  const selectedStudent = useMemo(() => {
    return students.find(
      (student) => String(student.student_id) === selectedStudentId
    );
  }, [selectedStudentId, students]);

  async function handleSubmit(event) {
    event.preventDefault();

    if (!selectedStudentId) {
      setErrorMessage("اختر طالبًا من أعضاء الفريق المقبولين.");
      return;
    }

    const confirmed = window.confirm(
      `هل تريد تعيين المهمة للطالب: ${selectedStudent?.name || ""}؟`
    );

    if (!confirmed) {
      return;
    }

    setIsAssigning(true);
    setErrorMessage("");

    try {
      const response = await assignStudentToTask(
        assignmentTaskId,
        selectedStudentId
      );

      if (!response?.success) {
        setErrorMessage(
          response?.message || "تعذر تعيين المهمة للطالب."
        );
        return;
      }

      setSuccessData(response.data);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setIsAssigning(false);
    }
  }

  if (isLoadingStudents) {
    return (
      <section className="assign-student-state-card">
        <LoaderCircle size={29} className="assign-student-spinner" />

        <div>
          <h2>جاري جلب أعضاء الفريق</h2>
          <p>
            يتم الآن تحميل الطلاب المقبولين والفعّالين لهذا المشروع.
          </p>
        </div>
      </section>
    );
  }

  if (successData) {
    return (
      <section className="assign-student-success-card">
        <div className="assign-student-success-icon">
          <CheckCircle2 size={31} />
        </div>

        <div>
          <span>تم تعيين المهمة بنجاح</span>

          <h2>
            {successData.assigned_student?.name ||
              selectedStudent?.name ||
              "الطالب المحدد"}
          </h2>

          <p>
            أصبحت المهمة مرتبطة بالطالب. عند العودة إلى تفاصيل المشروع
            سيظهر اسم الطالب ضمن معلومات المهمة.
          </p>
        </div>

        <div className="assign-student-success-actions">
          <Link
            to={`/supervisor/projects/${assignmentId}`}
            className="assign-student-primary-link"
          >
            العودة إلى تفاصيل المشروع
          </Link>

          <button
            type="button"
            className="assign-student-secondary-button"
            onClick={() =>
              navigate(
                `/supervisor/projects/${assignmentId}/students`
              )
            }
          >
            عرض الطلاب المقبولين
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="assign-student-page">
      <div className="assign-student-header">
        <div>
          <Link
            to={`/supervisor/projects/${assignmentId}`}
            className="assign-student-back-link"
          >
            <ArrowRight size={18} />
            العودة إلى تفاصيل المشروع
          </Link>

          <span className="assign-student-kicker">
            المشروع رقم #{assignmentId} · المهمة رقم #{assignmentTaskId}
          </span>

          <h2>تعيين طالب للمهمة</h2>

          <p>
            اختر طالبًا من أعضاء الفريق المقبولين فقط. لا يمكن تعيين
            المهمة لطالب لم يتم قبوله في المشروع.
          </p>
        </div>

        <button
          type="button"
          className="assign-student-refresh-button"
          onClick={loadActiveStudents}
          disabled={isLoadingStudents || isAssigning}
        >
          <RefreshCw size={18} />
          تحديث القائمة
        </button>
      </div>

      {errorMessage && (
        <div className="assign-student-inline-error">
          <AlertCircle size={18} />
          <span>{errorMessage}</span>
        </div>
      )}

      {students.length === 0 ? (
        <section className="assign-student-empty-card">
          <UsersRound size={30} />

          <div>
            <h3>لا يوجد طلاب مقبولون لهذا المشروع</h3>

            <p>
              يجب أولًا قبول طالب واحد على الأقل من طلبات التقديم قبل
              إمكانية توزيع أي مهمة.
            </p>
          </div>

          <Link
            to={`/supervisor/projects/${assignmentId}`}
            className="assign-student-primary-link"
          >
            العودة إلى تفاصيل المشروع
          </Link>
        </section>
      ) : (
        <form
          className="assign-student-form-card"
          onSubmit={handleSubmit}
        >
          <div className="assign-student-form-heading">
            <div className="assign-student-heading-icon">
              <UserCheck size={22} />
            </div>

            <div>
              <h3>اختر الطالب المسؤول</h3>

              <p>
                تظهر هنا أسماء الطلاب المقبولين فقط من هذا المشروع.
              </p>
            </div>
          </div>

          <label className="assign-student-select-field">
            <span>الطالب المقبول *</span>

            <select
              value={selectedStudentId}
              onChange={(event) =>
                setSelectedStudentId(event.target.value)
              }
              disabled={isAssigning}
            >
              <option value="">اختر طالبًا من الفريق</option>

              {students.map((student) => (
                <option
                  key={student.student_id}
                  value={student.student_id}
                >
                  {student.name} — {student.email}
                </option>
              ))}
            </select>
          </label>

          {selectedStudent && (
            <section className="assign-student-preview-card">
              <div className="assign-student-avatar">
                <UserRound size={22} />
              </div>

              <div>
                <span>الطالب المختار</span>
                <h4>{selectedStudent.name}</h4>
                <p>{selectedStudent.email}</p>
              </div>

              <div className="assign-student-role">
                <span>الدور</span>
                <strong>{getRoleLabel(selectedStudent.role)}</strong>
              </div>
            </section>
          )}

          <div className="assign-student-form-footer">
            <p>
              بعد التعيين، ستظهر المهمة ضمن مسؤوليات الطالب المحدد.
            </p>

            <button
              type="submit"
              className="assign-student-submit-button"
              disabled={isAssigning || !selectedStudentId}
            >
              {isAssigning ? (
                <LoaderCircle
                  size={18}
                  className="assign-student-spinner"
                />
              ) : (
                <UserCheck size={18} />
              )}

              {isAssigning
                ? "جاري تعيين المهمة..."
                : "تعيين المهمة للطالب"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}