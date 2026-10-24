import { redirect } from "next/navigation";

/** The lesson content used to live here; old links forward to the lesson page. */
export default async function LessonStartRedirect({ params }: { params: Promise<{ slug: string; lessonId: string }> }) {
  const { slug, lessonId } = await params;
  redirect(`/courses/${slug}/lessons/${lessonId}`);
}
