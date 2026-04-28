export const Card = ({ children, className = "" }) => {
  return (
    <div className={`rounded-2xl border border-[#d8e2eb] bg-white p-4 shadow-sm ${className}`}>
      {children}
    </div>
  );
};

export const CardContent = ({ children, className = "" }) => {
  return (
    <div className={`text-[#10243a] ${className}`}>
      {children}
    </div>
  );
};
