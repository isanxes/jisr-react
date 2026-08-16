import httpClient from "../../../api/httpClient";

export async function getEvaluationAppeals({
  status = "pending",
  perPage = 15,
} = {}) {
  const response = await httpClient.get("supervisor/evaluation-appeals", {
    params: {
      status,
      per_page: perPage,
    },
  });

  return response.data;
}

export async function getEvaluationAppealDetails(appealId) {
  const response = await httpClient.get(
    `supervisor/evaluation-appeals/${appealId}`
  );

  return response.data;
}

export async function reviewEvaluationAppeal(
  appealId,
  decision,
  reviewNotes
) {
  const response = await httpClient.patch(
    `supervisor/evaluation-appeals/${appealId}/review`,
    {
      decision,
      review_notes: reviewNotes.trim(),
    }
  );

  return response.data;
}