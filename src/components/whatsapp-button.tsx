import { site, whatsappLink } from "@/lib/site";
import { WhatsAppIcon } from "./whatsapp-icon";

export function WhatsAppButton() {
  const primary = site.whatsapp[0];
  return (
    <a
      href={whatsappLink(primary.number)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 font-semibold text-white shadow-lg shadow-black/15 transition hover:scale-105"
    >
      <WhatsAppIcon className="h-6 w-6" />
      <span className="hidden sm:inline">Chat with us</span>
    </a>
  );
}
