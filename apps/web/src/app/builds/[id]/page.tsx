"use client";
import { useParams } from "next/navigation";
import { BuildDetailPage } from "@/components/tools";

export default function Page() {
  const params = useParams<{ id: string }>();
  return <BuildDetailPage buildId={params.id}/>;
}
