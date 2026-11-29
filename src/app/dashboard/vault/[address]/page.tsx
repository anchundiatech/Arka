import { Suspense } from "react";
import { redirect } from "next/navigation";

export default function VaultDetailPage({
  params,
}: {
  params: Promise<{ address: string }>;
}) {
  return (
    <Suspense fallback={null}>
      {params.then(({ address }) => {
        redirect(`/vault/${address}`);
        return <></>;
      })}
    </Suspense>
  );
}
