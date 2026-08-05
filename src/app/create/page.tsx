import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCategories } from "@/app/actions/sites";
import WizardClient from "./WizardClient";
import SignOutButton from "@/components/SignOutButton";

export default async function CreatePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/create");

  const categories = await getCategories();

  return (
    <div>
      <div className="max-w-lg mx-auto px-6 pt-4 flex justify-end">
        <SignOutButton />
      </div>
      <WizardClient categories={categories} />
    </div>
  );
}
