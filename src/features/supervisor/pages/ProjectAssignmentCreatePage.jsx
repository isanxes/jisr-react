import { useState } from "react";
import { Link, useParams } from "react-router";
import {
  ArrowRight,
  CheckCircle2,
  LoaderCircle,
  Plus,
  Trash2,
  UsersRound,
} from "lucide-react";

import { getApiErrorMessage } from "../../../api/apiError";
import { assignProjectToStudents } from "../api/projectAssignmentsApi";
import "../projectAssignmentCreate.css";

function createStudentRow() {
  return {
    rowId: `${Date.now()}-${Math.random()}`,
    studentId: "",
    role: "",
  };
}

export default function ProjectAssignmentCreatePage() {
  const { templateId } = useParams();

  const [students, setStudents] = useState(() => [createStudentRow()]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [assignment, setAssignment] = useState(null);

  function handleStudentChange(rowId, event) {
    const { name, value } = event.target;

    setStudents((currentStudents) =>
      currentStudents.map((student) =>
        student.rowId === rowId
          ? { ...student, [name]: value }
          : student
      )
    );
  }

  function addStudentRow() {
    setStudents((currentStudents) => [
      ...currentStudents,
      createStudentRow(),
    ]);
  }

  function removeStudentRow(rowId) {
    setStudents((currentStudents) => {
      if (currentStudents.length === 1) {
        return currentStudents;
      }

      return currentStudents.filter(
        (student) => student.rowId !== rowId
      );
    });
  }

  function resetForm() {
    setStudents([createStudentRow()]);
    setFormError("");
    setSuccessMessage("");
    setAssignment(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const cleanedStudents = students.map((student) => ({
      ...student,
      studentId: student.studentId.trim(),
      role: student.role.trim(),
    }));

    const hasEmptyField = cleanedStudents.some(
      (student) => !student.studentId || !student.role
    );

    if (hasEmptyField) {
      setFormError("أدخل رقم الطالب ودوره لكل عضو في المجموعة.");
      return;
    }

    const studentIds = cleanedStudents.map((student) => student.studentId);

    if (new Set(studentIds).size !== studentIds.length) {
      setFormError("لا يمكن إضافة الطالب نفسه أكثر من مرة.");
      return;
    }

    setIsSubmitting(true);
    setFormError("");
    setSuccessMessage("");
    setAssignment(null);

    try {
      const response = await assignProjectToStudents(
        templateId,
        cleanedStudents
      );

      if (!response?.success) {
        setFormError(
          response?.message || "تعذر إسناد المشروع للطلاب."
        );
        return;
      }

      setAssignment(response.data);

      setSuccessMessage(
        response.message || "تم إسناد المشروع للمجموعة بنجاح."
      );
    } catch (error) {
      setFormError(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="project-assignment-page">
      <div className="project-assignment-header">
        <div>
          <span className="project-assignment-kicker">
            إدارة المشاريع / الإسناد
          </span>

          <h2>إسناد المشروع لمجموعة طلاب</h2>

          <p>
            أضف الطلاب المشاركين في المشروع وحدد دور كل طالب ضمن
            المجموعة.
          </p>
        </div>

        <Link
          to="/supervisor/project-templates"
          className="assignment-back-link"
        >
          <ArrowRight size={18} />
          العودة إلى القوالب
        </Link>
      </div>

      <div className="assignment-template-strip">
        <span>رقم قالب المشروع</span>
        <strong>#{templateId}</strong>

        <span className="assignment-strip-note">
          ستُوزع المهام على الطلاب في الخطوة التالية.
        </span>
      </div>

      {successMessage && assignment ? (
        <section className="assignment-success-card">
          <div className="assignment-success-icon">
            <CheckCircle2 size={34} />
          </div>

          <div className="assignment-success-content">
            <span>تم الإسناد بنجاح</span>

            <h3>{assignment.project_template?.title || "المشروع"}</h3>

            <p>{successMessage}</p>

            <div className="assignment-meta">
              <span>رقم الإسناد: #{assignment.id}</span>
              <span>الحالة: {assignment.status}</span>
              <span>عدد المهام: {assignment.assignment_tasks?.tasks?.length || 0}</span>
            </div>
<div className="assignment-created-tasks">
  <h4>المهام التي تنتظر توزيعها على الطلاب</h4>

  <div className="assignment-task-list">
    {assignment.assignment_tasks?.tasks?.map((task) => (
      <article className="assignment-task-item" key={task.id}>
        <div>
          <strong>{task.title}</strong>
          <span>
            ترتيب المهمة: {task.order_index}
          </span>
        </div>

        <Link
          to={`/supervisor/assignment-tasks/${task.id}/assign-student`}
          className="assignment-task-link"
        >
          إسناد طالب للمهمة
        </Link>
      </article>
    ))}
  </div>
</div>

<div className="assignment-success-actions">
  <button
    type="button"
    className="assignment-secondary-button"
    onClick={resetForm}
  >
    إسناد مجموعة أخرى
  </button>

  <Link
    to="/supervisor"
    className="assignment-primary-link"
  >
    العودة إلى لوحة التحكم
  </Link>
</div>
          </div>
        </section>
      ) : (
        <form
          className="project-assignment-card"
          onSubmit={handleSubmit}
        >
          <div className="assignment-card-heading">
            <div className="assignment-heading-icon">
              <UsersRound size={22} />
            </div>

            <div>
              <h3>أعضاء مجموعة المشروع</h3>
              <p>
                كل عضو يحصل على دور واضح، بينما إسناد الـ Tasks سيتم
                لاحقًا بشكل منفصل.
              </p>
            </div>
          </div>

          {formError && (
            <p className="assignment-error-message">{formError}</p>
          )}

          <div className="students-list">
            {students.map((student, index) => (
              <article className="student-row" key={student.rowId}>
                <span className="student-row-number">
                  {index + 1}
                </span>

                <label>
                  رقم الطالب
                  <input
                    type="number"
                    name="studentId"
                    value={student.studentId}
                    onChange={(event) =>
                      handleStudentChange(student.rowId, event)
                    }
                    placeholder="مثال: 3"
                    min="1"
                    required
                  />
                </label>

                <label>
                  دوره ضمن المشروع
                  <input
                    type="text"
                    name="role"
                    value={student.role}
                    onChange={(event) =>
                      handleStudentChange(student.rowId, event)
                    }
                    placeholder="مثال: Backend Developer"
                    required
                  />
                </label>

                <button
                  type="button"
                  className="remove-student-button"
                  onClick={() => removeStudentRow(student.rowId)}
                  disabled={students.length === 1}
                  aria-label="حذف الطالب"
                  title="حذف الطالب"
                >
                  <Trash2 size={19} />
                </button>
              </article>
            ))}
          </div>

          <button
            type="button"
            className="add-student-button"
            onClick={addStudentRow}
          >
            <Plus size={18} />
            إضافة طالب آخر
          </button>

          <div className="assignment-form-footer">
            <button
              type="button"
              className="assignment-clear-button"
              onClick={resetForm}
              disabled={isSubmitting}
            >
              مسح البيانات
            </button>

            <button
              type="submit"
              className="assignment-submit-button"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle size={19} className="assignment-spinner" />
                  جاري إسناد المشروع...
                </>
              ) : (
                <>
                  <UsersRound size={19} />
                  إسناد المشروع للمجموعة
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}