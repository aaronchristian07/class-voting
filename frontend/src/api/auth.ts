import axios from "axios"

let _accessToken: string = '';
export const getAccessToken = () => _accessToken;

interface LoginRequest {
    password: string,
}

export const loginApi = async (
    password: string,
): Promise<void> => {
    return axios
        .post(`/api/auth/login`, {
            password,
        } satisfies LoginRequest)
        .then((res) => {
            _accessToken = res.data.accessToken;
        })
        .catch((e) => {
            switch (e.response?.status) {
                case 401: throw new Error("Incorrect password");
                case 429: throw new Error("Too many requests, try again in a minute");
            }
            throw new Error("Login failed");
        })
}

export const refreshApi = async (): Promise<void> => {
    return axios
        .post('/api/auth/refresh',
            null, {
            withCredentials: true,
        })
        .then((res) => {
            _accessToken = res.data.accessToken;
        })
        .catch((e) => {
            switch (e.response?.status) {
                case 401: throw new Error("Invalid access token");
                case 429: throw new Error("Too many requests, try again in a minute");
            }
            throw new Error("Refresh failed");
        })
}

export const logoutApi = async (): Promise<void> => {
    return axios
        .post('/api/auth/logout',
            null, {
            withCredentials: true,
        })
        .then((_) => {
            _accessToken = '';
        })
        .catch((e) => {
            if (e instanceof Error) throw e;
            else throw new Error("Logout failed");
        })
}