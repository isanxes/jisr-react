import { Navigate, Route, Routes } from "react-router";

import LandingPage from "./features/landing/pages/LandingPage";
import AuthPage from "./features/auth/pages/AuthPage";
import OtpVerificationPage from "./features/auth/pages/OtpVerificationPage";


import ThemeToggle from "./components/ThemeToggle";


import SupervisorDashboardPage from "./features/supervisor/pages/SupervisorDashboardPage";
import SupervisorProjectsPage from "./features/supervisor/pages/SupervisorProjectsPage";
import SupervisorPlaceholderPage from "./features/supervisor/pages/SupervisorPlaceholderPage";
import ProjectTemplateCreatePage from "./features/supervisor/pages/ProjectTemplateCreatePage";
import ProjectTaskCreatePage from "./features/supervisor/pages/ProjectTaskCreatePage";
import AssignStudentToTaskPage from "./features/supervisor/pages/AssignStudentToTaskPage";
import SupervisorProjectDetailsPage from "./features/supervisor/pages/SupervisorProjectDetailsPage";
import ProjectApplicationsPage from "./features/supervisor/pages/ProjectApplicationsPage";
import ProjectActiveStudentsPage from "./features/supervisor/pages/ProjectActiveStudentsPage";
import ProjectStudentEvaluationPage from "./features/supervisor/pages/ProjectStudentEvaluationPage";
import ProjectEvaluationDetailsPage from "./features/supervisor/pages/ProjectEvaluationDetailsPage";
import ProjectFinalEvaluationPage from "./features/supervisor/pages/ProjectFinalEvaluationPage";
import SupervisorLayout from "./layouts/SupervisorLayout";
import SpecializationSupervisorsPage from "./features/supervisor/pages/SpecializationSupervisorsPage";
import ProtectedSupervisorLeadRoute from "./features/auth/components/ProtectedSupervisorLeadRoute";
import EvaluationAppealsPage from "./features/supervisor/pages/EvaluationAppealsPage";
import EvaluationAppealDetailsPage from "./features/supervisor/pages/EvaluationAppealDetailsPage";
import ProjectEvaluationEditPage from "./features/supervisor/pages/ProjectEvaluationEditPage";
import LeadProjectEvaluationsPage from "./features/supervisor/pages/LeadProjectEvaluationsPage";
import MyRevisionEvaluationsPage from "./features/supervisor/pages/MyRevisionEvaluationsPage";
import LeadProjectAssignmentsPage from "./features/supervisor/pages/LeadProjectAssignmentsPage";
import ProtectedSupervisorRoute from "./routes/ProtectedSupervisorRoute";

//ADMIN 

import ProtectedAdminRoute from "./features/auth/components/ProtectedAdminRoute";
import AdminLayout from "./layouts/AdminLayout";
import AdminDashboardPage from "./features/admin/pages/AdminDashboardPage";
import AdminCreateSupervisorPage from "./features/admin/pages/AdminCreateSupervisorPage";
import AdminUsersPage from "./features/admin/pages/AdminUsersPage";
import AdminRolesPage from "./features/admin/pages/AdminRolesPage";
import AdminOpportunitiesPage from "./features/admin/pages/AdminOpportunitiesPage";
import AdminComplaintsPage from "./features/admin/pages/AdminComplaintsPage";
import AdminCompanyVerificationPage from "./features/admin/pages/AdminCompanyVerificationPage";

export default function App() {
  return (
      <>
      <ThemeToggle />
    <Routes>


<Route
  path="/admin"
  element={
    <ProtectedAdminRoute>
      <AdminLayout />
    </ProtectedAdminRoute>
  }
>
  <Route index element={<AdminDashboardPage />} />
  <Route path="users" element={<AdminUsersPage />} />
  <Route path="roles" element={<AdminRolesPage />} />
  <Route path="opportunities" element={<AdminOpportunitiesPage />} />
  <Route path="complaints" element={<AdminComplaintsPage />} />

  <Route
  path="company-verification"
  element={<AdminCompanyVerificationPage />}
/>
  
  <Route
    path="supervisors/create"
    element={<AdminCreateSupervisorPage />}
  />
</Route>



      <Route path="/" element={<LandingPage />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/verify-otp" element={<OtpVerificationPage />} />

      <Route element={<ProtectedSupervisorRoute />}>
        <Route path="/supervisor" element={<SupervisorLayout />}>
          <Route index element={<SupervisorDashboardPage />} />

          <Route
            path="projects"
            element={<SupervisorProjectsPage />}
          />
          <Route
  path="projects/:assignmentId"
  element={<SupervisorProjectDetailsPage />}
/>
<Route
  path="projects/:assignmentId/students"
  element={<ProjectActiveStudentsPage />}
/>
<Route
  path="projects/:assignmentId/students/:studentId/evaluation"
  element={<ProjectStudentEvaluationPage />}
/>


<Route


  path="projects/:assignmentId/applications/:templateId"
  element={<ProjectApplicationsPage />}
/>

          <Route
            path="project-templates"
            element={<Navigate to="/supervisor/projects" replace />}
          />

          <Route
            path="project-templates/create"
            element={<ProjectTemplateCreatePage />}
          />

        <Route
  path="projects/:assignmentId/tasks/create"
  element={<ProjectTaskCreatePage />}
/>

<Route
  path="projects/:assignmentId/tasks/:assignmentTaskId/assign-student"
  element={<AssignStudentToTaskPage />}
/>

          <Route
            path="assigned-projects"
            element={<Navigate to="/supervisor/projects" replace />}
          />

          <Route
            path="tasks"
            element={
              <SupervisorPlaceholderPage
                title="المهام المرفوعة من الطلاب"
                description="هنا ستظهر المهام وتوزيعها على الطلاب."
              />
            }
          />

          <Route
            path="reviews"
            element={
              <SupervisorPlaceholderPage
                title="قيد المراجعة من قبلي"
                description="هنا ستظهر المهام التي أرسلها الطلاب للمراجعة."
              />
            }
          />

          <Route
            path="evaluations"
            element={
              <SupervisorPlaceholderPage
                title="سجل التقييمات"
                description="هنا ستظهر تقييمات وشهادات المشاريع التي أنشأها المشرف."
              />
            }
          />
<Route
  path="evaluations/:evaluationId"
  element={<ProjectEvaluationDetailsPage />}
/>
<Route
  path="projects/:assignmentId/final-evaluation"
  element={<ProjectFinalEvaluationPage />}
/>
<Route
  path="evaluations/:evaluationId/edit"
  element={<ProjectEvaluationEditPage />}
/>

<Route
  path="lead/evaluations"
  element={
    <ProtectedSupervisorLeadRoute>
      <LeadProjectEvaluationsPage />
    </ProtectedSupervisorLeadRoute>
  }
/>
<Route
  path="lead/projects"
  element={
    <ProtectedSupervisorLeadRoute>
      <LeadProjectAssignmentsPage />
    </ProtectedSupervisorLeadRoute>
  }
/>

<Route
  path="my-evaluations/revisions"
  element={<MyRevisionEvaluationsPage />}
/>


<Route
  path="specialization-supervisors"
  element={
    <ProtectedSupervisorLeadRoute>
      <SpecializationSupervisorsPage />
    </ProtectedSupervisorLeadRoute>
  }
/>
<Route
  path="evaluation-appeals"
  element={
    <ProtectedSupervisorLeadRoute>
      <EvaluationAppealsPage />
    </ProtectedSupervisorLeadRoute>
  }
/>
<Route
  path="evaluation-appeals/:appealId"
  element={
    <ProtectedSupervisorLeadRoute>
      <EvaluationAppealDetailsPage />
    </ProtectedSupervisorLeadRoute>
  }
/>

          <Route
            path="profile"
            element={
              <SupervisorPlaceholderPage
                title="الملف الشخصي"
                description="هنا سنعرض ونعدّل بيانات المشرف لاحقًا."
              />
            }
          />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />

    
    </Routes>
     </>
  );
}