import httpClient from "../../../api/httpClient";

function normalizeAuthResponse(payload) {
  const nestedData =
    payload?.data && typeof payload.data === "object" ? payload.data : {};

  return {
    ...payload,
    ...nestedData,
    token: payload?.token || nestedData?.token || payload?.access_token || nestedData?.access_token,
    user: payload?.user || nestedData?.user,
  };
}

export async function loginUser(loginData) {
  const response = await httpClient.post("login", {
    email: loginData.email,
    password: loginData.password,
  });

  return normalizeAuthResponse(response.data);
}

export async function verifyLoginOtp(otpData) {
  const response = await httpClient.post("login/verify-otp", {
    email: otpData.email,
    code: otpData.code,
  });

  return normalizeAuthResponse(response.data);
}

export async function logoutUser() {
  const response = await httpClient.post("logout");

  return response.data;
}