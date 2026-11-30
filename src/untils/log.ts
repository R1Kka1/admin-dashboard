import { postObject } from "../api/api"

interface AddLogParams {
    action: string;
    target: string;
    detail: string;
}

export async  function addLog({action,target,detail}:AddLogParams) {
    const userData = localStorage.getItem("user");

    const user = userData ? JSON.parse(userData) : null;

    const token = localStorage.getItem('token');
    await postObject("http://localhost:3002/api/logs", {
        operator: user?.username || "未知用户",
        action,
        target,
        detail,
        createdAt: new Date().toISOString()
    },{
        headers: { Authorization: `Bearer ${token}` }
    });
}