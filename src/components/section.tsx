export function SectionHeading({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <h2 className="text-3xl font-extrabold sm:text-4xl">{title}</h2>
      {intro && <p className="mt-4 text-lg leading-relaxed">{intro}</p>}
    </div>
  );
}
