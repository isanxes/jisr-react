import { useState } from "react";
import { useLocation, useNavigate } from "react-router";

import logo from "../../../assets/logo.png";
import { getApiErrorMessage } from "../../../api/apiError";
import { loginUser } from "../api/authApi";
import "../auth.css";

export default function AuthPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formMessage] = useState(location.state?.message || "");
  const [formError, setFormError] = useState("");

  const [loginForm, setLoginForm] = useState({
    email: "",
    password: "",
  });

  function handleLoginChange(event) {
    const { name, value } = event.target;

    setLoginForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));
  }

  async function handleLoginSubmit(event) {
    event.preventDefault();

    setIsSubmitting(true);
    setFormError("");

    try {
      const response = await loginUser(loginForm);

      if (!response.requires_otp) {
        setFormError("لم يتم طلب رمز التحقق من الخادم.");
        return;
      }

      sessionStorage.setItem("pending_otp_email", loginForm.email);

      navigate("/verify-otp", {
        state: {
          email: loginForm.email,
        },
      });
    } catch (error) {
      setFormError(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-brand">
          <img src={logo} alt="شعار منصة جسر" className="auth-logo" />

          <div>
            <h1>منصة جسر</h1>
            <p>تسجيل دخول المشرفين والآدمن</p>
          </div>
        </div>

        {formMessage && (
          <p className="form-message success-message">{formMessage}</p>
        )}

        {formError && (
          <p className="form-message error-message">{formError}</p>
        )}

        <form className="auth-form" onSubmit={handleLoginSubmit}>
          <div className="form-heading">
            <h2>تسجيل الدخول</h2>
            <p>
              أدخل بيانات حسابك، وسيتم إرسال رمز تحقق OTP إلى بريدك
              الإلكتروني.
            </p>
          </div>

          <label>
            البريد الإلكتروني
            <input
              type="email"
              name="email"
              value={loginForm.email}
              onChange={handleLoginChange}
              placeholder="example@email.com"
              required
            />
          </label>

          <label>
            كلمة المرور
            <input
              type="password"
              name="password"
              value={loginForm.password}
              onChange={handleLoginChange}
              placeholder="أدخل كلمة المرور"
              required
            />
          </label>

          <button
            type="submit"
            className="auth-submit-button"
            disabled={isSubmitting}
          >
            {isSubmitting ? "جاري التحقق..." : "متابعة"}
          </button>
        </form>
      </section>
    </main>
  );
}