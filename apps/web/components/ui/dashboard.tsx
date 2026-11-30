import { Globe, Grip, Search } from 'lucide-react';
import type { ReactNode } from 'react';
import { inferTone, type StatusTone } from '../../lib/status';

const badgeClasses: Record<StatusTone, string> = {
  neutral: 'bg-neutral-surface text-neutral-fg', info: 'bg-primary-soft text-primary', success: 'bg-success-surface text-success-fg',
  warning: 'bg-warning-surface text-warning-fg', danger: 'bg-danger-surface text-danger-fg',
};
export function Heading({title,description,action}:{title:string;description:string;action?:ReactNode}) {return <div className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-2xl font-semibold tracking-tight">{title}</h1><p className="mt-2 text-muted">{description}</p></div>{action}</div>;}
export function Badge({children,tone}:{children:ReactNode;tone?:StatusTone}) {return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${badgeClasses[tone ?? inferTone(String(children))]}`}>{children}</span>;}
export function AppIcon({name}:{name:string}) {return <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-inset text-primary">{name.includes('Chrome')||name.includes('Firefox')?<Globe size={22}/>:<Grip size={22}/>}</span>;}
export function SearchField({value,onChange,placeholder='Search applications...'}:{value:string;onChange:(value:string)=>void;placeholder?:string}) {return <label className="field flex min-w-0 flex-1 items-center gap-2 px-3 py-2.5"><Search size={17} className="text-muted"/><input aria-label={placeholder} placeholder={placeholder} value={value} onChange={event=>onChange(event.target.value)} className="min-w-0 w-full bg-transparent text-foreground outline-none placeholder:text-muted"/></label>;}
export function Empty({reset}:{reset:()=>void}) {return <div className="p-16 text-center"><Search className="mx-auto mb-4 text-muted"/><h3 className="font-semibold">No matching results</h3><p className="mt-2 text-muted">Try adjusting your search or filters.</p><button onClick={reset} className="mt-4 text-primary underline">Reset filters</button></div>;}
export function download(name:string,text:string,type='text/plain') {const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
