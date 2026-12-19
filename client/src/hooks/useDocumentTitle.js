import { useEffect } from 'react';

const APP_NAME = 'SupportPilot';

/** Each page names itself in the browser tab, which is also what screen readers announce first. */
export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME;
  }, [title]);
}
