import httpClient from "../../../api/httpClient";

export async function createProjectTemplate(projectData) {
  const response = await httpClient.post(
    "supervisor/project-templates",
    {
      title: projectData.title,
      description: projectData.description,
      level: projectData.level,
      expected_outcome: projectData.expectedOutcome,
    }
  );

  return response.data;
}

export async function createProjectTask(projectTemplateId, taskData) {
  const response = await httpClient.post(
    `supervisor/project-templates/${projectTemplateId}/tasks`,
    {
      title: taskData.title.trim(),
      description: taskData.description.trim(),
      status: "todo",
      estimated_hours: Number(taskData.estimatedHours),
      github_branch_or_link:
        taskData.githubBranchOrLink.trim() || null,
      order_index: Number(taskData.orderIndex),
    }
  );

  return response.data;
}