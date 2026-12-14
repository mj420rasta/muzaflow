import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

/** Signs a private file URI for display; re-signs whenever the URI changes. */
export default function useSignedUrl(fileUri) {
  const [url, setUrl] = useState("");

  useEffect(() => {
    let active = true;
    if (!fileUri) {
      setUrl("");
      return undefined;
    }
    base44.integrations.Core.CreateFileSignedUrl({ file_uri: fileUri })
      .then((result) => {
        if (active) setUrl(result?.signed_url || "");
      })
      .catch(() => {
        if (active) setUrl("");
      });
    return () => {
      active = false;
    };
  }, [fileUri]);

  return url;
}