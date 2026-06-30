import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 p-6">
      <Skeleton className="h-12 w-52" />
      <div className="grid gap-4 lg:grid-cols-[1.25fr_2fr]">
        <Skeleton className="h-80 w-full" />
        <Skeleton className="h-[28rem] w-full" />
      </div>
    </div>
  );
}
