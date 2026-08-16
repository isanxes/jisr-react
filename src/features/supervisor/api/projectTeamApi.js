import httpClient from "../../../api/httpClient";

export async function getActiveProjectStudents(assignmentId) {
  const response = await httpClient.get(
    `supervisor/project-assignments/${assignmentId}/active-students`
  );

  return response.data;
}