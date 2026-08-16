import httpClient from "../../../api/httpClient";

export async function getProjectTemplateApplications(templateId) {
  const response = await httpClient.get(
    `supervisor/project-templates/${templateId}/applications`
  );

  return response.data;
}

export async function acceptProjectApplication(applicationId) {
  const response = await httpClient.post(
    `supervisor/project-template-applications/${applicationId}/accept`
  );

  return response.data;
}

export async function rejectProjectApplication(applicationId) {
  const response = await httpClient.post(
    `supervisor/project-template-applications/${applicationId}/reject`
  );

  return response.data;
}