import { useEffect, useState } from "react";
import { offlineQueue, QUEUE_EVENT } from "../api";
import { useI18n } from "../i18n";
import { IconAlert } from "./Icons";

/** Shows offline state and pending logs; flushes the queue when back online. */
export default function OfflineBanner() {
  const { t } = useI18n();
  const [online, setOnline] = useState(navigator.onLine);
  const [pending, setPending] = useState(offlineQueue.size());

  useEffect(() => {
    const update = () => setPending(offlineQueue.size());
    const goOnline = () => {
      setOnline(true);
      offlineQueue.flush();
    };
    const goOffline = () => setOnline(false);
    window.addEventListener(QUEUE_EVENT, update);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    offlineQueue.flush();
    return () => {
      window.removeEventListener(QUEUE_EVENT, update);
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  if (online && pending === 0) return null;

  return (
    <div className="offline-banner" role="status">
      <IconAlert />
      <span>
        {!online
          ? pending
            ? t("offline.pending", { n: pending })
            : t("offline.offline")
          : t("offline.syncing", { n: pending })}
      </span>
    </div>
  );
}
