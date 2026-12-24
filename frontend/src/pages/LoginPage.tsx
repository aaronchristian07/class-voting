import { type FormEvent, useState } from "react";
import { loginApi } from "../api/auth";
import { useNavigate } from "react-router";
import AppShell from "../components/AppShell";
import StatusAlert from "../components/StatusAlert";

const LoginPage = () => {
    const [error, setError] = useState<string>("");
    const [password, setPassword] = useState<string>("");
    const [loading, setLoading] = useState<boolean>(false);
    const navigate = useNavigate();

    const handleLogin = async (e?: FormEvent) => {
        e?.preventDefault();
        if (loading) return;
        setLoading(true);
        setError("");
        await loginApi(password)
            .then(() => {
                navigate("/host");
            })
            .catch((err) => {
                setError(err instanceof Error ? err.message : "Login failed");
            })
            .finally(() => {
                setLoading(false);
            });
    };

    return (
        <AppShell width="narrow">
            <div className="card stack">
                <div className="page-header" style={{ marginBottom: 0 }}>
                    <h1 className="page-title">Host sign in</h1>
                    <p className="page-subtitle">
                        Enter the host password to manage voting sessions.
                    </p>
                </div>

                <form className="stack" onSubmit={handleLogin}>
                    <div className="field">
                        <label htmlFor="password-tf" className="field-label">
                            Host Password
                        </label>
                        <input
                            type="password"
                            name="password"
                            id="password-tf"
                            className="input"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </div>

                    <StatusAlert variant="error" message={error} />

                    <button
                        type="submit"
                        className="btn btn--warm"
                        disabled={loading}
                        style={{ width: "100%" }}
                    >
                        {loading ? "Signing in..." : "Login"}
                    </button>
                </form>
            </div>
        </AppShell>
    );
};

export default LoginPage;
