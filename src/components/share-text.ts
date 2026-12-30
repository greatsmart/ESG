/** Opens the phone's share sheet, or WhatsApp where there is none. */
export async function shareText(text: string) {
  if (navigator.share) {
    try {
      return await navigator.share({ text });
    } catch (error) {
      if ((error as Error).name === "AbortError") return;
    }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
}
