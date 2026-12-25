const LoadingPage = () => {
    return (
        <div className="card waiting-card" role="status" aria-live="polite">
            <div className="waiting-pulse" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                </svg>
            </div>
            <h2 className="page-title">Session not started yet</h2>
            <p className="page-subtitle">Waiting for the host to start the session</p>
        </div>
    );
};

export default LoadingPage;
