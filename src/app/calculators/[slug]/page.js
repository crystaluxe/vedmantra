import { notFound } from "next/navigation";
import VedicTools from "@/components/VedicTools";
import { tools, getTool } from "@/lib/calculator-list.mjs";
export const dynamicParams = false;
export const generateStaticParams = () => tools.map(({ slug }) => ({ slug }));
export async function generateMetadata({ params }) {
  const item = getTool((await params).slug);
  if (!item) notFound();
  return {
    title: item.title + " calculator | Vedmantra",
    description: item.description,
  };
}
export default async function CalculatorPage({ params }) {
  const { slug } = await params;
  if (!getTool(slug)) notFound();
  return <VedicTools key={slug} tool="calculators" slug={slug} />;
}
