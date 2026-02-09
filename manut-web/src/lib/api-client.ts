import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api';

const apiClient = axios.create({
    baseURL: API_URL,
    withCredentials: true, // Use Cookies
    headers: {
        'Content-Type': 'application/json',
    }
});

// Request interceptor to add the auth token header
apiClient.interceptors.request.use(
    (config) => {
        if (typeof window !== 'undefined') {
            const token = localStorage.getItem('token');
            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor to handle errors globally if needed
apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        // Handle 401 Unauthorized globally
        if (error.response?.status === 401) {
            // Redirect to login or clear state?
            // window.location.href = '/login'; 
            // Careful with loops
        }
        return Promise.reject(error);
    }
);

export default apiClient;
