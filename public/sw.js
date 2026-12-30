// Shows reminders. It keeps nothing offline.
self.addEventListener("push", (event) => {
  const { title, body, url, tag } = event.data ? event.data.json() : {};
  event.waitUntil(self.registration.showNotification(title || "ESG", { body, tag, icon: "/icon-192.png", data: { url: url || "/home" } }));
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data.url, self.location.origin).href;
  event.waitUntil(self.clients.matchAll({ type: "window" }).then(async (open) => {
    const tab = open[0];
    if (!tab) return self.clients.openWindow(url);
    await tab.focus();
    return tab.navigate(url);
  }));
});
