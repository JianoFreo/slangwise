import type { ReactNode } from "react";
import { Empty, ErrorNote, Loading } from "@/components/ui";
import { useContributor } from "../Contributor";

/** Shows the page only once languages are known, and explains when none are assigned. */
export default function LanguageGate({ children }: { children: ReactNode }) {
  const { loading, error, assigned } = useContributor();
  if (loading) return <Loading />;
  if (error) return <ErrorNote message={error} />;
  if (assigned && assigned.length === 0) return <Empty title="No languages assigned yet">Ask an admin to assign you the languages you can review.</Empty>;
  return <>{children}</>;
}
