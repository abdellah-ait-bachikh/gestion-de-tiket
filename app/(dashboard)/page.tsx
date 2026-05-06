// app/(dashboard)/page.tsx
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import Dashboard from "@/components/dashboard/Dashboard";

const Page = async () => {
  const session = await auth();

  if (!session || !session.user) {
    redirect("/login");
  }

  return <Dashboard user={session.user} />;
};

export default Page;