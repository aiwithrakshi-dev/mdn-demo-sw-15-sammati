export async function api<T = any>(path: string, data?: unknown, method?: string): Promise<T> {
 const response = await fetch('/api/v1' + path, {method: method || (data ? 'POST' : 'GET'), credentials:'include', headers:{'Content-Type':'application/json','X-Requested-With':'Sammati'}, ...(data ? {body:JSON.stringify(data)} : {})});
 const body = await response.json();
 if (!response.ok) throw new Error(body.error?.message || 'This action could not be completed. Please try again.');
 return body;
}
export type Resource = {id:string;title:string;description?:string;status:string;source?:string;createdAt?:string;[key:string]:any};
export const count = (n:number) => Number(n || 0).toLocaleString('en-IN');
export const dateLabel = (date?:string) => date ? new Date(date).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}) : '—';
