import "server-only";
import { PUBLIC_CHAT_DAILY_LIMIT } from "@/lib/chat-agent/credits";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { StoreMiniPlan } from "@/app/(app)/shop/bookstore/MiniPlansStoreSection";

export async function listStorePlans(): Promise<StoreMiniPlan[]> {
 const store=supabaseAdmin();
 if(!store) return [];
 const {data}=await store.from("ai_credit_plans")
   .select("id,name,price,duration_days,public_code,recommended,public_chat_quota,conversation_quota,writing_53_quota,writing_54_quota")
   .eq("active",true).eq("published",true).not("public_code","is",null).order("sort_order");
 return (data??[]).filter(p=>Boolean(p.public_code)).map(p=>({...p,public_chat_daily_limit:PUBLIC_CHAT_DAILY_LIMIT}));
}
