const Button = ({ children, onClick, className = "", type = "button" }) => {
  return (
    <button
      type={type}
      onClick={onClick}
      className={`inline-flex items-center justify-center rounded-xl bg-[#5f7f95] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#4f6d83] ${className}`}
    >
      {children}
    </button>
  );
};

export default Button;
