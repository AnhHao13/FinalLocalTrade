import { Marketplace } from '../../marketplace';

export default async function Verify({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <Marketplace code={code} />;
}
