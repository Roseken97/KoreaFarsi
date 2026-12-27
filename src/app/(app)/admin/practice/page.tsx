import type { Metadata } from "next";
import { Notice } from "@/components/ui/Notice";
import { appAdminAccess } from "../guard";
import { loadPracticeAdmin } from "@/lib/practice/studio/admin-data";
import { PracticeStudioAdmin } from "./PracticeStudioAdmin";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "مرکز مدیریت تمرین‌ها", robots: { index: false } };
export default async function PracticeAdminPage(){
 const access=await appAdminAccess('/admin/practice');
 if(access!=='ok')return <Notice tone={access==='forbidden'?'error':undefined}>دسترسی ندارید.</Notice>;
 const data=await loadPracticeAdmin().catch(()=>null);
 return data?<PracticeStudioAdmin data={data}/>:<Notice tone="error">بارگذاری مرکز مدیریت تمرین‌ها ممکن نشد.</Notice>;
}
