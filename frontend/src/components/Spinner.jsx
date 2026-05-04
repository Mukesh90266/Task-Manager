const Spinner = ({ fullPage = false, size = 'default' }) => {
  const cls = `spinner ${size === 'sm' ? 'spinner-sm' : ''}`;
  if (fullPage) {
    return (
      <div className="spinner-overlay">
        <div className={cls} />
      </div>
    );
  }
  return <div className={cls} />;
};

export default Spinner;
