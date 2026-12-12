const pages: Record<string, { title: string; purpose: string; panels: [string, string][] }> = {
 Network: { title: 'Network inventory', purpose: 'Explore all nodes, their connections, and available capacity.', panels: [['Network topology', 'Connections between aggregation nodes and uplinks.'], ['Node inventory', 'Device details, service areas, and maintenance status.'], ['Capacity planning', 'Available bandwidth and utilization across the network.']] },
 Incidents: { title: 'Incident management', purpose: 'Coordinate investigations from detection through resolution.', panels: [['Incident queue', 'Triage by priority, status, and subscriber impact.'], ['Ownership & response', 'Assignments, escalation paths, and response targets.'], ['Resolution history', 'Completed investigations and operational notes.']] },
 Analytics: { title: 'Network performance', purpose: 'Understand long-term service reliability and performance trends.', panels: [['Service reliability', 'Availability and service-level trends over time.'], ['Performance trends', 'Latency, packet loss, and traffic patterns.'], ['Impact analysis', 'Subscriber impact and recurring incident patterns.']] },
 Settings: { title: 'Workspace settings', purpose: 'Manage monitoring preferences and operational notifications.', panels: [['Monitoring preferences', 'Thresholds and refresh settings.'], ['Notifications', 'Alert channels and escalation preferences.'], ['Workspace access', 'Team roles and permissions.']] },
};
export function PagePreview({ page }: { page: string }) {
 const content=pages[page];
 if(!content)return null;
 return <section className="page-preview" aria-labelledby="preview-title"><h1 id="preview-title">{content.title}</h1><p className="preview-purpose">{content.purpose}</p><span className="preview-label">Page preview · Not implemented in this prototype</span><div className="preview-grid">{content.panels.map(([title,description])=><article className="card preview-panel" key={title}><h2>{title}</h2><p>{description}</p><div className="preview-lines" aria-hidden="true"><i/><i/><i/></div></article>)}</div></section>;
}
