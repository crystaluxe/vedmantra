import Panel from "@/components/team/Panel";
export const metadata = { robots: { index: false, follow: false } };
export default function Page() {
  return <Panel admin={true} delegated={true}/>;
}
