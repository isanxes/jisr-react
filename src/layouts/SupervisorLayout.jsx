import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router";
import {
  Award,
  ClipboardCheck,
  FolderKanban,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Menu,
  PanelRightClose,
  PanelRightOpen,
  PlusCircle,
  UserRound,
  ShieldCheck,
  FileCheck2,
  FileWarning,

} from "lucide-react";

import logo from "../assets/logo.png";
import { getApiErrorMessage } from "../api/apiError";
import { logoutUser } from "../features/auth/api/authApi";
import {
  clearAuthSession,
  getStoredUser,
} from "../features/auth/utils/authStorage";
import "./supervisorLayout.css";

const baseNavigationGroups = [
  {
    label: "الرئيسية",
    items: [
      {
        label: "لوحة التحكم",
        to: "/supervisor",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    label: "إدارة المشاريع",
    items: [
      {
        label: "مشاريعي",
        to: "/supervisor/projects",
        icon: FolderKanban,
      },
    ],
  },
  {
    label: "متابعة الطلاب",
    items: [
      {
        label: "المهام المسندة",
        to: "/supervisor/tasks",
        icon: ListTodo,
      },
      {
        label: "قيد المراجعة",
        to: "/supervisor/reviews",
        icon: ClipboardCheck,
      },
    ],
  },
  {
    label: "التقييمات",
    items: [
      {
        label: "سجل التقييمات",
        to: "/supervisor/evaluations",
        icon: Award,
      },
      {
  label: "تقييمات تحتاج تعديل",
  to: "/supervisor/my-evaluations/revisions",
  icon: FileWarning,
},
    ],
  },



];

const pageTitles = {
  "/supervisor": "لوحة التحكم",
  "/supervisor/projects": "مشاريعي",
  "/supervisor/project-templates": "مشاريعي",
  "/supervisor/project-templates/create": "إنشاء مشروع",
  "/supervisor/assigned-projects": "مشاريعي",
  "/supervisor/tasks": "المهام المسندة",
  "/supervisor/reviews": "قيد المراجعة",
  "/supervisor/evaluations": "سجل التقييمات",
  "/supervisor/my-evaluations/revisions": "تقييمات تحتاج تعديل",
  "/supervisor/specialization-supervisors": "مشرفو الاختصاص",
  "/supervisor/evaluation-appeals": "اعتراضات التقييم",
  "/supervisor/lead/evaluations": "تقييمات الاختصاص",
  "/supervisor/lead/projects": "مشاريع الاختصاص",
  "/supervisor/profile": "الملف الشخصي",
};
function getCurrentPageTitle(pathname) {
  if (/^\/supervisor\/evaluations\/[^/]+\/edit$/.test(pathname)) {
    return "تعديل التقييم";
  }

  if (/^\/supervisor\/evaluations\/[^/]+$/.test(pathname)) {
    return "نتيجة التقييم";
  }

  if (/^\/supervisor\/evaluation-appeals\/[^/]+$/.test(pathname)) {
    return "تفاصيل الاعتراض";
  }

  if (/^\/supervisor\/projects\/[^/]+\/final-evaluation$/.test(pathname)) {
    return "التقييم النهائي";
  }

  if (
    /^\/supervisor\/projects\/[^/]+\/students\/[^/]+\/evaluation$/.test(
      pathname
    )
  ) {
    return "تقييم الطالب";
  }

  if (/^\/supervisor\/projects\/[^/]+\/students$/.test(pathname)) {
    return "الطلاب المقبولون";
  }

  if (
    /^\/supervisor\/projects\/[^/]+\/applications\/[^/]+$/.test(
      pathname
    )
  ) {
    return "طلبات التقديم";
  }

  if (/^\/supervisor\/projects\/[^/]+$/.test(pathname)) {
    return "تفاصيل المشروع";
  }

  return pageTitles[pathname] || "لوحة المشرف";
}

function getInitials(name = "") {
  return name
    .trim()
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}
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

export default function SupervisorLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = getStoredUser();
  const userRoleNames = getUserRoleNames(user);
const isSupervisorLead = userRoleNames.includes("supervisor_lead");

const navigationGroups = isSupervisorLead
  ? [
      ...baseNavigationGroups,
    {
  label: "حوكمة المشرفين",
  items: [
    {
      label: "مشرفو الاختصاص",
      to: "/supervisor/specialization-supervisors",
      icon: ShieldCheck,
    },

 
    {
      label: "اعتراضات التقييم",
      to: "/supervisor/evaluation-appeals",
      icon: ClipboardCheck,
    },

       {
  label: "تقييمات الاختصاص",
  to: "/supervisor/lead/evaluations",
  icon: FileCheck2,
},

    {
  label: "مشاريع الاختصاص",
  to: "/supervisor/lead/projects",
  icon: FolderKanban,
},

  ],
}
    ]
  : baseNavigationGroups;

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

const currentTitle = getCurrentPageTitle(location.pathname);

  function closeMobileMenu() {
    setIsMobileMenuOpen(false);
  }

  function handleSidebarToggle() {
    const isMobile = window.matchMedia("(max-width: 960px)").matches;

    if (isMobile) {
      setIsMobileMenuOpen(false);
      return;
    }

    setIsSidebarCollapsed((currentValue) => !currentValue);
  }

  function handleMobileMenuOpen() {
    setIsMobileMenuOpen(true);
  }

  async function handleLogout() {
    const confirmed = window.confirm("هل أنت متأكد أنك تريد تسجيل الخروج؟");

    if (!confirmed) {
      return;
    }

    setIsLoggingOut(true);
    setErrorMessage("");

    try {
      await logoutUser();

      clearAuthSession();

      navigate("/auth", {
        replace: true,
      });
    } catch (error) {
      if (error?.response?.status === 401) {
        clearAuthSession();

        navigate("/auth", {
          replace: true,
        });

        return;
      }

      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="supervisor-layout">
      {isMobileMenuOpen && (
        <button
          type="button"
          className="sidebar-overlay"
          aria-label="إغلاق القائمة"
          onClick={closeMobileMenu}
        />
      )}

      <aside
        className={[
          "supervisor-sidebar",
          isSidebarCollapsed ? "is-collapsed" : "",
          isMobileMenuOpen ? "is-mobile-open" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <div className="sidebar-brand">
          <img src={logo} alt="شعار منصة جسر" className="sidebar-logo" />

          <div className="brand-copy">
            <strong>منصة جسر</strong>
            <span>لوحة المشرف</span>
          </div>

          <button
            type="button"
            className="sidebar-collapse-button"
            onClick={handleSidebarToggle}
            aria-label="طي أو توسيع القائمة"
          >
            {isSidebarCollapsed ? (
              <PanelRightOpen size={20} />
            ) : (
              <PanelRightClose size={20} />
            )}
          </button>
        </div>

        <nav className="sidebar-navigation">
          {navigationGroups.map((group) => (
            <div className="navigation-group" key={group.label}>
              <p className="navigation-group-title">{group.label}</p>

              {group.items.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    title={isSidebarCollapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      [
                        "sidebar-nav-link",
                        isActive ? "is-active" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")
                    }
                    onClick={closeMobileMenu}
                  >
                    <Icon size={20} strokeWidth={2.1} />
                    <span className="nav-label">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <NavLink
            to="/supervisor/profile"
            title={isSidebarCollapsed ? "الملف الشخصي" : undefined}
            className={({ isActive }) =>
              [
                "sidebar-nav-link",
                "profile-link",
                isActive ? "is-active" : "",
              ]
                .filter(Boolean)
                .join(" ")
            }
            onClick={closeMobileMenu}
          >
            <UserRound size={20} strokeWidth={2.1} />
            <span className="nav-label">الملف الشخصي</span>
          </NavLink>

          <div className="sidebar-user-summary">
            <div className="sidebar-user-avatar">
              {getInitials(user?.name) || "م"}
            </div>

            <div className="sidebar-user-copy">
              <strong>{user?.name || "مشرف"}</strong>
              <span>مشرف</span>
            </div>
          </div>

          <button
            type="button"
            className="sidebar-logout-button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            title={isSidebarCollapsed ? "تسجيل الخروج" : undefined}
          >
            <LogOut size={20} />
            <span className="logout-label">
              {isLoggingOut ? "جاري الخروج..." : "تسجيل الخروج"}
            </span>
          </button>
        </div>
      </aside>

      <section className="supervisor-content-shell">
        <header className="supervisor-topbar">
          <div className="topbar-title-area">
            <button
              type="button"
              className="mobile-menu-button"
              onClick={handleMobileMenuOpen}
              aria-label="فتح القائمة"
            >
              <Menu size={23} />
            </button>

            <div>
              <span className="topbar-eyebrow">منصة جسر / المشرف</span>
              <h1>{currentTitle}</h1>
            </div>
          </div>

          <NavLink
            to="/supervisor/project-templates/create"
            className="topbar-primary-action"
          >
            <PlusCircle size={19} />
            <span>إنشاء مشروع</span>
          </NavLink>
        </header>

        {errorMessage && (
          <p className="layout-error-message">{errorMessage}</p>
        )}

        <main className="supervisor-page-content">
          <Outlet />
        </main>
      </section>
    </div>
  );
}