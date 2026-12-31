import type { Metadata } from "next";
import { getFromBackend } from "@/lib/backend";
import { PublicForm } from "./public-form";

type Props = PageProps<"/f/[slug]">;

const getForm = (slug: string) =>
  getFromBackend<{ title: string }>(`/public/forms/${encodeURIComponent(slug)}`);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { title } = await getForm((await params).slug);
  return { title, description: null };
}

export default async function PublicFormPage({ params }: Props) {
  const { slug } = await params;
  await getForm(slug);
  return <PublicForm slug={slug} />;
}
