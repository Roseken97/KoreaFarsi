import { getAdminUser } from "@/lib/admin";
import { getMessages } from "@/lib/i18n/server";
import { getLocks } from "@/lib/locks/server";
import { LOCK_SECTIONS } from "@/lib/locks/sections";
import { LockedLinks } from "./LockedLinks";

/** Works out which paths are locked right now and hands them to the client-side greying. */
export async function LockedLinksServer() {
  const locks = await getLocks();
  const paths = LOCK_SECTIONS.filter((s) => locks[s.key]?.locked || (s.parent && locks[s.parent]?.locked)).map((s) => s.path);
  if (paths.includes("/shop")) paths.push("/bookstore");
  if (!paths.length) return null;
  const [admin, { locale }] = await Promise.all([getAdminUser(), getMessages()]);
  return <LockedLinks paths={paths} admin={!!admin} fa={locale !== "en"} />;
}
