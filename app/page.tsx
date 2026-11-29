import { PAGE_HTML } from "@/lib/page-html";
import ScriptLoader from "@/components/script-loader";

// The Travel Options page, ported as-is: its markup is rendered verbatim and
// its behaviour script runs client-side after mount (components/script-loader).
export default function Home() {
  return (
    <>
      <div dangerouslySetInnerHTML={{ __html: PAGE_HTML }} />
      <ScriptLoader />
    </>
  );
}
