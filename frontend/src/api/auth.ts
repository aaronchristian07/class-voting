import axios from "axios"

// let accessToken: string = '';

interface LoginRequest {
    password: string,
}

export const loginApi = async (
   password: string, 
): Promise<void> => {
    return axios
        // .post(`${BASE_URL}/api/auth/login`, {
        .post(`/api/auth/login`, {
            password,
        } satisfies LoginRequest)
        .then((_) => {
            // accessToken = res.data.accessToken;
        })
        .catch((e) => {
            switch (e.response?.status) {
                case 401: throw new Error("Incorrect password");
                case 429: throw new Error("Too many requests, try again in a minute");
            }
            throw new Error("Login failed");
        })
}