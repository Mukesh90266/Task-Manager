const StatusBadge = ({ status }) => {
  const cls = `badge badge-${status}`;
  const label = status === 'in-progress' ? 'In Progress' : status;
  return <span className={cls}>{label}</span>;
};

export const PriorityBadge = ({ priority }) => (
  <span className={`badge badge-${priority}`}>{priority}</span>
);

export default StatusBadge;
