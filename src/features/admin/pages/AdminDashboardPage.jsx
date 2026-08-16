import { useEffect, useState } from "react";
import {
  AlertCircle,
  BarChart3,
  Building2,
  LoaderCircle,
  Shield,
  UserCheck,
  UserX,
} from "lucide-react";

import { getApiErrorMessage } from "../../../api/apiError";
import { getAdminDashboardStats } from "../api/adminApi";
import "../adminDashboard.css";

const dashboardCards = [
  {
    key: "published_opportunities",
    label: "الفرص المنشورة",
    icon: BarChart3,
  },
  {
    key: "active_users",
    label: "المستخدمون النشطون",
    icon: UserCheck,
  },
  {
    key: "blocked_users",
    label: "المستخدمون المحظورون",
    icon: UserX,
  },
  {
    key: "total_companies",
    label: "الشركات",
    icon: Building2,
  },
  {
    key: "total_supervisors",
    label: "المشرفون",
    icon: Shield,
  },
];

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  async function loadDashboardStats() {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const response = await getAdminDashboardStats();

      if (!response?.status && !response?.success) {
        setStats(null);
        setErrorMessage(
          response?.message || "تعذر جلب إحصائيات لوحة التحكم."
        );
        return;
      }

      setStats(response.data);
    } catch (error) {
      setStats(null);
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadDashboardStats();
  }, []);

  if (isLoading) {
    return (
      <section className="admin-dashboard-state-card">
        <LoaderCircle size={28} className="admin-dashboard-spinner" />

        <div>
          <h2>جاري تحميل لوحة التحكم</h2>
          <p>يتم الآن جلب إحصائيات الآدمن من الخادم.</p>
        </div>
      </section>
    );
  }

  if (errorMessage) {
    return (
      <section className="admin-dashboard-state-card is-error">
        <AlertCircle size={28} />

        <div>
          <h2>تعذر تحميل لوحة التحكم</h2>
          <p>{errorMessage}</p>
        </div>

        <button type="button" onClick={loadDashboardStats}>
          إعادة المحاولة
        </button>
      </section>
    );
  }

  return (
    <section className="admin-dashboard-page">
      <div className="admin-dashboard-header">
        <span>Admin Dashboard</span>
        <h2>لوحة تحكم الآدمن</h2>
        <p>
          ملخص سريع لحالة المنصة من حيث المستخدمين، الشركات، الفرص،
          والمشرفين.
        </p>
      </div>

      <section className="admin-dashboard-grid">
        {dashboardCards.map((card) => {
          const Icon = card.icon;

          return (
            <article className="admin-dashboard-card" key={card.key}>
              <Icon size={24} />

              <span>{card.label}</span>

              <strong>{stats?.[card.key] ?? 0}</strong>
            </article>
          );
        })}
      </section>
    </section>
  );
}