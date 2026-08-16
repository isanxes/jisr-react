import "../supervisorDashboard.css";

export default function SupervisorPlaceholderPage({ title, description }) {
  return (
    <section className="dashboard-empty-state">
      <div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
    </section>
  );
}