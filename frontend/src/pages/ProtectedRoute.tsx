import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router";
import { refreshApi } from "../api/auth";
import AppShell from "../components/AppShell";

type Status = "checking" | "valid" | "invalid";

const ProtectedRoute = () => {
    const [status, setStatus] = useState<Status>("checking");

    useEffect(() => {
        let isMounted = true;

        const authorizeUser = async () => {
            try {
                await refreshApi();
                if (isMounted) {
                    setStatus("valid");
                }
            } catch (e) {
                if (isMounted) {
                    setStatus("invalid");
                    console.error(
                        e instanceof Error ? e.message : "Refresh failed",
                    );
                }
            }
        };

        authorizeUser();

        return () => {
            isMounted = false;
        };
    }, []);

    if (status === "checking") {
        return (
            <AppShell width="narrow">
                <div className="card waiting-card" role="status" aria-live="polite">
                    <p className="page-subtitle">Loading...</p>
                </div>
            </AppShell>
        );
    }

    if (status.toLowerCase() === "valid") {
        return <Outlet />;
    }
    return <Navigate to="/auth/login" replace />;
};

export default ProtectedRoute;
