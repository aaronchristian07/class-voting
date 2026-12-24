interface StatusAlertProps {
    variant: "error" | "success";
    message: string;
}

const StatusAlert = ({ variant, message }: StatusAlertProps) => {
    if (!message) return null;

    return (
        <div
            className={`alert ${variant === "error" ? "alert--error" : "alert--success"}`}
            role={variant === "error" ? "alert" : "status"}
        >
            {variant === "error" ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, marginTop: "2px" }}>
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
            ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, marginTop: "2px" }}>
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
            )}
            <span>{message}</span>
        </div>
    );
};

export default StatusAlert;
