import { NavLink, Outlet, useNavigate } from "react-router";
import {
  BarChart3,
  Building2,
  ClipboardList,
  LogOut,
  Shield,
  UserCog,
  UsersRound,
  MessageSquareWarning,
} from "lucide-react";

import httpClient from "../api/httpClient";
import { getStoredUser } from "../features/auth/utils/authStorage";
import "./adminLayout.css";

const adminNavigationItems = [
  {
    label: "لوحة التحكم",
    to: "/admin",
    icon: BarChart3,
    end: true,
  },
  {
    label: "المستخدمون",
    to: "/admin/users",
    icon: UsersRound,
  },
  {
    label: "إنشاء مشرف",
    to: "/admin/supervisors/create",
    icon: Shield,
  },
  {
    label: "إدارة الأدوار",
    to: "/admin/roles",
    icon: UserCog,
  },
  {
    label: "فرص العمل",
    to: "/admin/opportunities",
    icon: ClipboardList,
  },

{
  label: "الشكاوى",
  to: "/admin/complaints",
  icon: MessageSquareWarning,
},

  {
    label: "تحقق الشركات",
    to: "/admin/company-verification",
    icon: Building2,
  },
];

export default function AdminLayout() {
  const navigate = useNavigate();
  const user = getStoredUser();

  async function handleLogout() {
    try {
      await httpClient.post("logout");
    } catch {
      // حتى لو فشل logout من السيرفر، نحذف الجلسة محليًا.
    } finally {
      localStorage.removeItem("jisr_token");
      localStorage.removeItem("jisr_user");
      navigate("/login", { replace: true });
    }
  }

  return (
    <section className="admin-shell" dir="rtl">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-brand">
          <span>Jisr</span>
          <strong>لوحة الآدمن</strong>
        </div>

        <nav className="admin-sidebar-nav">
          {adminNavigationItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  isActive
                    ? "admin-sidebar-link is-active"
                    : "admin-sidebar-link"
                }
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="admin-sidebar-user">
          <span>مسجل دخول كآدمن</span>
          <strong>{user?.name || "Admin"}</strong>
          <small>{user?.email || "لا يوجد بريد"}</small>

          <button type="button" onClick={handleLogout}>
            <LogOut size={17} />
            تسجيل الخروج
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <Outlet />
      </main>
    </section>
  );
}