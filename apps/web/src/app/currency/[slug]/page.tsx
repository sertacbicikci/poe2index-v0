import { Detail, meta, type Props } from "@/components/price-detail";
export const revalidate = 300;
export function generateMetadata(props: Props) {
  return meta(props, false);
}
export default function Page(props: Props) {
  return Detail(props, false);
}
