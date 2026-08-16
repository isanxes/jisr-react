import { useEffect } from "react";
import { useNavigate } from "react-router";

import logo from "../../../assets/logo.png";
import "../landing.css";

export default function LandingPage() {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate("/auth");
    }, 4500);

    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <main className="landing-page">
      <section className="landing-content">
        <img
          src={logo}
          alt="شعار منصة جسر"
          className="landing-logo"
        />

        <h1>منصة جسر</h1>

        <p>نربط الخبرات بالفرص</p>

        <div className="loading-dots" aria-label="جاري التحميل">
          <span />
          <span />
          <span />
        </div>

        <button
          type="button"
          className="start-button"
          onClick={() => navigate("/auth")}
        >
          ابدأ الآن
        </button>
      </section>
    </main>
  );
}