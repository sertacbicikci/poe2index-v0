import { seo } from "@/lib/seo";
import { CommunityPage } from "@/components/community";

export default function Page() { return <CommunityPage/>; }

export const metadata = seo("/community", "Community Sign In", "Sign in to manage your PoE2Index community account.", false);
