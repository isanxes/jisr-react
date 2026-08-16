import { Link } from "react-router";
import {
  ArrowLeft,
  ClipboardList,
  FolderPlus,
  UserRoundCheck,
} from "lucide-react";

import { getStoredUser } from "../../auth/utils/authStorage";
import "../supervisorDashboard.css";

export default function SupervisorDashboardPage() {
  const user = getStoredUser();

  return (
    <section className="dashboard-page">
      <div className="dashboard-hero">
        <div>
          <span className="dashboard-kicker">مساحة عمل المشرف</span>

          <h2>مرحبًا، {user?.name || "مشرف"} 👋</h2>

          <p>
            أنشئ مشاريع منظمة، وزع المهام على الطلاب، ثم راقب التقدم
            والتقييمات من مكان واحد.
          </p>
        </div>

        <Link
          to="/supervisor/project-templates/create"
          className="dashboard-create-button"
        >
          <FolderPlus size={20} />
          إنشاء قالب مشروع
        </Link>
      </div>

      <section className="workflow-section">
        <div className="section-heading">
          <div>
            <span>مسار العمل</span>
            <h3>كيف تبدأ إدارة مشروع جديد؟</h3>
          </div>
        </div>

        <div className="workflow-grid">
          <article className="workflow-card">
            <div className="workflow-icon">
              <FolderPlus size={21} />
            </div>

            <strong>1. أنشئ قالب المشروع</strong>

            <p>
              أضف عنوان المشروع ووصفه والنتائج المتوقعة منه.
            </p>
          </article>

          <article className="workflow-card">
            <div className="workflow-icon">
              <ClipboardList size={21} />
            </div>

            <strong>2. أضف المهام</strong>

            <p>
              قسّم المشروع إلى مهام مستقلة قابلة للتوزيع.
            </p>
          </article>

          <article className="workflow-card">
            <div className="workflow-icon">
              <UserRoundCheck size={21} />
            </div>

            <strong>3. أسند المشروع والمهام</strong>

            <p>
              اختر مجموعة الطلاب ثم حدد المهمة الخاصة بكل طالب.
            </p>
          </article>
        </div>
      </section>

      <section className="dashboard-empty-state">
        <div>
          <h3>لا توجد مؤشرات فعلية بعد</h3>

          <p>
            ستظهر هنا إحصاءات المشاريع والمهام والمراجعات بعد ربط
            واجهات الـ API الخاصة بها.
          </p>
        </div>

        <Link to="/supervisor/project-templates">
          الذهاب إلى قوالب المشاريع
          <ArrowLeft size={18} />
        </Link>
      </section>
    </section>
  );
}