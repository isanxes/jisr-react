import httpClient from "../../../api/httpClient";

export async function getAdminDashboardStats() {
  const response = await httpClient.get("admin/dashboard");

  return response.data;
}

export async function createSupervisorAccount({
  name,
  email,
  password,
  specialization,
  isVolunteer,
}) {
  const response = await httpClient.post("admin/supervisors", {
    name: name.trim(),
    email: email.trim(),
    password,
    specialization,
    is_volunteer: Boolean(isVolunteer),
  });

  return response.data;
}

export async function getAdminUsers({
  role = "",
  page = 1,
  perPage = 20,
} = {}) {
  const params = {
    page,
    per_page: perPage,
  };

  if (role) {
    params.role = role;
  }

  const response = await httpClient.get("admin/users", {
    params,
  });

  return response.data;
}

export async function blockAdminUser(userId) {
  const response = await httpClient.post(`admin/users/${userId}/block`);

  return response.data;
}

export async function unblockAdminUser(userId) {
  const response = await httpClient.post(`admin/users/${userId}/unblock`);

  return response.data;
}
export async function updateAdminUserRole(
  userId,
  { operation, role, roleData = null }
) {
  const payload = {
    operation,
    role,
  };

  if (roleData) {
    payload.role_data = {
      specialization: roleData.specialization,
      is_volunteer: Boolean(roleData.isVolunteer),
    };
  }

  const response = await httpClient.patch(
    `admin/users/${userId}/roles`,
    payload
  );

  return response.data;
}
export async function getAdminOpportunities({
  status = "",
  type = "",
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

  if (type) {
    params.type = type;
  }

  if (search.trim()) {
    params.search = search.trim();
  }

  const response = await httpClient.get("admin/opportunities", {
    params,
  });

  return response.data;
}
export async function getAdminComplaints({
  status = "",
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

  const response = await httpClient.get("admin/complaints", {
    params,
  });

  return response.data;
}

export async function updateAdminComplaint(
  complaintId,
  { status, resolutionNotes = "" }
) {
  const payload = {
    status,
  };

  if (resolutionNotes.trim()) {
    payload.resolution_notes = resolutionNotes.trim();
  }

  const response = await httpClient.patch(
    `admin/complaints/${complaintId}`,
    payload
  );

  return response.data;
}
export async function getAdminUnverifiedCompanies({
  page = 1,
  perPage = 15,
} = {}) {
  const response = await httpClient.get("admin/CompanyUnverified", {
    params: {
      page,
      per_page: perPage,
    },
  });

  return response.data;
}

export async function getAdminCompanyDetails(companyId) {
  const response = await httpClient.get(`admin/companyDetails/${companyId}`);

  return response.data;
}

export async function verifyAdminCompany(companyId) {
  const response = await httpClient.post(`admin/companiesVerify/${companyId}`);

  return response.data;
}

export async function rejectAdminCompany(companyId) {
  const response = await httpClient.post(`admin/companiesReject/${companyId}`);

  return response.data;
}