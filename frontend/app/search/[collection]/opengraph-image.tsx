import { connection } from "next/server";
import OpengraphImage from "components/opengraph-image";
import { getCollection } from "lib/api";

export default async function Image({
  params,
}: {
  params: Promise<{ collection: string }>;
}) {
  await connection();
  const { collection: handle } = await params;
  const collection = await getCollection(handle);
  const title = collection?.seo?.title || collection?.title;

  return await OpengraphImage({ title });
}
