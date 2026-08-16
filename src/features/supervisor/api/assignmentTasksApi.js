import httpClient from "../../../api/httpClient";

export async function assignStudentToTask(
  assignmentTaskId,
  studentId
) {
  const response = await httpClient.patch(
    `supervisor/assignment-tasks/${assignmentTaskId}/assign-student`,
    {
      student_id: Number(studentId),
    }
  );

  return response.data;
}

export async function startTaskReview(assignmentTaskId) {
  const response = await httpClient.patch(
    `supervisor/assignment-tasks/${assignmentTaskId}/start-review`
  );

  return response.data;
}

export async function approveTask(assignmentTaskId) {
  const response = await httpClient.patch(
    `supervisor/assignment-tasks/${assignmentTaskId}/approve`
  );

  return response.data;
}

export async function requestTaskRevision(
  assignmentTaskId,
  feedback
) {
  const response = await httpClient.patch(
    `supervisor/assignment-tasks/${assignmentTaskId}/request-revision`,
    {
      feedback: feedback.trim(),
    }
  );

  return response.data;
}