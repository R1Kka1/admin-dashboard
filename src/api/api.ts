import axios from "axios";
import type { AxiosError } from "axios";

function handleError(error: AxiosError) {
    if (error.response) {
        switch (error.response.status) {
            case 401:
                console.error("登录已过期");
                localStorage.removeItem("user");
                localStorage.removeItem("token");
                break;

            case 403:
                console.error("没有权限");
                break;

            case 404:
                console.error("资源不存在");
                break;

            case 500:
                console.error("服务器错误");
                break;

            default:
                console.error("请求失败");
        }
    } else if (error.request) {
        console.error("网络连接失败");
    } else {
        console.error("请求发生错误");
    }
}

const request = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL
});

//此处加请求拦截器会导致部署的页面登不上去 暂时不清楚什么情况 我还在学习中...

// 响应拦截器
request.interceptors.response.use(
    (response) => {
        return response;
    },
    (error) => {
        handleError(error);
        return Promise.reject(error);
    }
);

export function getList<T>(url: string, config ?: {headers: { Authorization: string}}) {
    return request.get<T>(url,config);
}

export function delObject<T>(url: string, config?: { headers: { Authorization: string }} ) {
    return request.delete<T>(url,config);
}

export function postObject<T>(url: string, object: T, config?: { headers: { Authorization: string } }) {
    return request.post<T>(url, object,config);
}

export function patchObject<T>(url: string, object: T, config?: { headers: { Authorization: string } }) {
    return request.patch<T>(url, object,config);
}

export function putObject<T>(url: string, object: T, config?: { headers: { Authorization: string } }) {
    return request.put<T>(url, object,config);
}