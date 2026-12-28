import Image from "next/image";
import Link from "next/link";

export function Brand({ href = "/", dark = false }: { href?: string; dark?: boolean }) {
  return (
    <Link href={href} className={`inline-flex items-center gap-2.5 font-display text-lg leading-none ${dark ? "text-white" : "text-navy"}`}>
      <Image src="/crest.png" alt="" width={48} height={41} priority />
      <span className="whitespace-nowrap">Exploits<br />Study Group</span>
    </Link>
  );
}
