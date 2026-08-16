import httpClient from "../../../api/httpClient";

export async function submitProjectStudentEvaluation(
  assignmentId,
  studentId,
  evaluationData
) {
  const formData = new FormData();

  formData.append(
    "general_comment",
    evaluationData.generalComment.trim()
  );

  evaluationData.items.forEach((item, index) => {
    formData.append(
      `items[${index}][evaluation_criteria_id]`,
      item.evaluationCriteriaId
    );

    formData.append(`items[${index}][score]`, item.score);

    formData.append(
      `items[${index}][evidence]`,
      item.evidence.trim()
    );

    formData.append(
      `items[${index}][comment]`,
      item.comment.trim()
    );

    item.evidenceUrls.forEach((url, urlIndex) => {
      if (url.trim()) {
        formData.append(
          `items[${index}][evidence_urls][${urlIndex}]`,
          url.trim()
        );
      }
    });

    item.evidenceImages.forEach((file) => {
      formData.append(`items[${index}][evidence_images][]`, file);
    });
  });

  const response = await httpClient.post(
    `supervisor/project-assignments/${assignmentId}/students/${studentId}/evaluation`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return response.data;
}

export async function getProjectEvaluationDetails(evaluationId) {
  const response = await httpClient.get(
    `supervisor/project-evaluations/${evaluationId}`
  );

  return response.data;
}

export async function getProjectAssignmentEvaluations(assignmentId) {
  const response = await httpClient.get(
    `supervisor/project-assignments/${assignmentId}/evaluations`
  );

  return response.data;
}

export async function getProjectAssignmentEvaluationSummary(assignmentId) {
  const response = await httpClient.get(
    `supervisor/project-assignments/${assignmentId}/evaluations/summary`
  );

  return response.data;
}
export async function requestProjectEvaluationRevision(
  evaluationId,
  reason
) {
  const response = await httpClient.post(
    `supervisor/project-evaluations/${evaluationId}/revision-requests`,
    {
      reason: reason.trim(),
    }
  );

  return response.data;
}

export async function updateProjectEvaluation(evaluationId, evaluationData) {
  const response = await httpClient.patch(
    `supervisor/project-evaluations/${evaluationId}`,
    {
      general_comment: evaluationData.generalComment.trim(),
      items: evaluationData.items.map((item) => ({
        id: Number(item.id),
        score: Number(item.score),
        comment: item.comment.trim(),
        evidence: item.evidence.trim(),
      })),
    }
  );

  return response.data;
}

export async function resubmitProjectEvaluation(
  evaluationId,
  resolutionNote
) {
  const response = await httpClient.post(
    `supervisor/project-evaluations/${evaluationId}/resubmit`,
    {
      resolution_note: resolutionNote.trim() || null,
    }
  );

  return response.data;
}
export async function getLeadProjectEvaluations({
  status = "submitted",
  scope = "specialization",
  page = 1,
  perPage = 15,
} = {}) {
  const response = await httpClient.get("supervisor/project-evaluations", {
    params: {
      status,
      scope,
      page,
      per_page: perPage,
    },
  });

  return response.data;
}

export async function getMyProjectEvaluations({
  status = "needs_revision",
  page = 1,
  perPage = 15,
} = {}) {
  const response = await httpClient.get(
    "supervisor/my-project-evaluations",
    {
      params: {
        status,
        page,
        per_page: perPage,
      },
    }
  );

  return response.data;
}