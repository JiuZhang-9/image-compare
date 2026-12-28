export function openExternalUrl(url: string) {
  if (window.electronAPI) {
    void window.electronAPI.app.openExternal(url);
    return;
  }

  window.open(url, "_blank", "noopener,noreferrer");
}
