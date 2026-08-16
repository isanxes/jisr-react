import httpClient from "../../../api/httpClient";

export async function getSameSpecializationSupervisors() {
  const response = await httpClient.get("supervisor/supervisors");

  return response.data;
}

export async function blockSupervisor(supervisorId, reason) {
  const response = await httpClient.post(
    `supervisor/supervisors/${supervisorId}/block`,
    {
      reason: reason.trim(),
    }
  );

  return response.data;
}

export async function unblockSupervisor(supervisorId, reason) {
  const response = await httpClient.post(
    `supervisor/supervisors/${supervisorId}/unblock`,
    {
      reason: reason.trim(),
    }
  );

  return response.data;
}

export async function getLeadProjectAssignments({
  status = "",
  supervisorId = "",
  search = "",
  page = 1,
  perPage = 15,
} = {}) {
  const params = {
    page,
    per_page: perPage,
  };

  if (status) {
    params.status = status;
  }

  if (supervisorId) {
    params.supervisor_id = supervisorId;
  }

  if (search.trim()) {
    params.search = search.trim();
  }

  const response = await httpClient.get(
    "supervisor/lead/project-assignments",
    {
      params,
    }
  );

  return response.data;
}

export async function changeProjectAssignmentSupervisor(
  assignmentId,
  newSupervisorId,
  reason
) {
  const response = await httpClient.patch(
    `supervisor/project-assignments/${assignmentId}/supervisor`,
    {
      new_supervisor_id: Number(newSupervisorId),
      reason: reason.trim(),
    }
  );

  return response.data;
}