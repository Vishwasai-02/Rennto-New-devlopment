const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1';
export async function api<T>(path:string, init:RequestInit={}):Promise<T>{const res=await fetch(`${baseURL}${path}`,{...init,headers:{'Content-Type':'application/json',...(init.headers||{})}});if(!res.ok)throw new Error(`API error: ${res.status}`);return res.json() as Promise<T>;}
export const adminApi={owners:()=>api('/owners/'),properties:()=>api('/properties/'),applications:()=>api('/bookings/applications/'),payments:()=>api('/payments/')};
