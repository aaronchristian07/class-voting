import { useState } from "react";
import { loginApi } from "../api/auth";
import { useNavigate } from "react-router";

const LoginPage = () => {
    const [error, setError] = useState<string>("");
    const [password, setPassword] = useState<string>("");
    const [loading, setLoading] = useState<boolean>(false);
    const navigate = useNavigate();
    
    const handleLogin = async () => {
        if (loading) return;
        setLoading(true);
        setError('');
        await loginApi(password)
            .then((_) => {
                navigate('/host');
            })
            .catch((e) => {
                setError(e instanceof Error ? e.message : "Login failed");
            })
            .finally(() => {
                setLoading(false);
            })
    }

    return (
        <div>
            <label htmlFor="password-tf">Host Password</label><br />
            <input type="password" name="password" id="password-tf" onChange={(e) => setPassword(e.target.value)} /><br />
            <button type="button" onClick={handleLogin} disabled={loading}>Login</button><br />
            {error !== '' ? (
                <p>{error}</p>
            ) : (
                <></>
            )}
        </div>
    )
}

export default LoginPage;