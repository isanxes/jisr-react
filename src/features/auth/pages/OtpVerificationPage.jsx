import { useState } from "react";
import { useLocation, useNavigate } from "react-router";

import logo from "../../../assets/logo.png";
import { getApiErrorMessage } from "../../../api/apiError";
import { verifyLoginOtp } from "../api/authApi";
import { saveAuthSession } from "../utils/authStorage";
import "../otp.css";

function getUserRoleNames(user) {
  if (!Array.isArray(user?.roles)) {
    return [];
  }

  return user.roles
    .map((role) => {
      if (typeof role === "string") {
        return role;
      }

      return role?.name;
    })
    .filter(Boolean);
}

export default function OtpVerificationPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const email =
    location.state?.email || sessionStorage.getItem("pending_otp_email");

  const [code, setCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  if (!email) {
    return (
      <main className="otp-page">
        <section className="otp-card">
          <h1>انتهت جلسة التحقق</h1>
          <p>عد إلى صفحة تسجيل الدخول وحاول مرة أخرى.</p>

          <button
            type="button"
            className="otp-submit-button"
            onClick={() => navigate("/auth")}
          >
            العودة لتسجيل الدخول
          </button>
        </section>
      </main>
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setIsSubmitting(true);
    setFormError("");

    try {
      const response = await verifyLoginOtp({
        email,
        code,
      });

      const user = response.user;
      const token = response.token;
      const roleNames = getUserRoleNames(user);

      if (!token || !user) {
        setFormError("تعذر إكمال تسجيل الدخول. بيانات الجلسة غير مكتملة.");
        return;
      }

      if (
        !roleNames.includes("admin") &&
        !roleNames.includes("supervisor") &&
        !roleNames.includes("supervisor_lead")
      ) {
        setFormError(
          "هذا الحساب لا يملك صلاحية دخول لوحة المشرف أو لوحة الآدمن."
        );
        return;
      }

      saveAuthSession({
        token,
        user,
      });

      sessionStorage.removeItem("pending_otp_email");

      if (roleNames.includes("admin")) {
        navigate("/admin", {
          replace: true,
        });
        return;
      }

      navigate("/supervisor", {
        replace: true,
      });
    } catch (error) {
      setFormError(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="otp-page">
      <section className="otp-card">
        <img src={logo} alt="شعار منصة جسر" className="otp-logo" />

        <h1>التحقق من الحساب</h1>

        <p className="otp-description">
          أدخل رمز التحقق المرسل إلى:
          <strong>{email}</strong>
        </p>

        {formError && (
          <p className="form-message error-message">{formError}</p>
        )}

        <form className="otp-form" onSubmit={handleSubmit}>
          <label>
            رمز التحقق
            <input
              type="text"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="أدخل رمز OTP"
              autoComplete="one-time-code"
              inputMode="numeric"
              required
            />
          </label>

          <button
            type="submit"
            className="otp-submit-button"
            disabled={isSubmitting}
          >
            {isSubmitting ? "جاري التحقق..." : "تأكيد الرمز"}
          </button>
        </form>

        <button
          type="button"
          className="otp-back-button"
          onClick={() => navigate("/auth")}
        >
          العودة لتسجيل الدخول
        </button>
      </section>
    </main>
  );
}