import { UsersNav } from "./UsersNav";

export default function UsersAdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="max-w-3xl">
      <UsersNav />
      {children}
    </div>
  );
}
