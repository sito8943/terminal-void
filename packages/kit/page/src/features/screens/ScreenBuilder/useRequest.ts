import { useEffect, useState } from "react";

/** Something to show once the page has it: its tab may have to open first. Asking again shows it again. */
export function useRequest(show: (wanted: string) => boolean) {
  const [request, setRequest] = useState<{ wanted: string }>();
  useEffect(() => {
    if (request && show(request.wanted)) setRequest(undefined);
  });
  return (wanted: string) => setRequest({ wanted });
}
