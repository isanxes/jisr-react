import httpClient from "../../../api/httpClient";

export async function getSupervisorProjects() {
  const response = await httpClient.get(
    "supervisor/project-assignments/all"
  );

  return response.data;
}
export async function getSupervisorProjectDetails(assignmentId) {
  const response = await httpClient.get(
    `supervisor/project-assignments/${assignmentId}`
  );

  return response.data;
}
/*
  هذا API قديم من التدفق السابق.
  نحتفظ به مؤقتًا، لكن لن نربطه بالواجهات الجديدة.
*/
export async function assignProjectToStudents(projectTemplateId, students) {
  const response = await httpClient.post(
    "supervisor/project-assignments",
    {
      project_template_id: Number(projectTemplateId),
      students: students.map((student) => ({
        student_id: Number(student.studentId),
        role: student.role.trim(),
      })),
    }
  );

  return response.data;
}