import type { CSSProperties } from "react";
import { preload } from "react-dom";

// The crest is one picture. Each part below shows its own cut-out of it, so the pieces can move on their own
// and the finished drawing is always the real logo. Coordinates are on a 1400 x 1198 sheet.
const CREST = "/crest-splash.webp";
const SHIELD = "M700 40 1176 102V640C1172 790 1130 880 1060 925 960 1015 830 1072 700 1130 570 1072 440 1015 340 925 270 880 228 790 224 640V102Z";
const BRANCHES = [
  { id: "left", stem: "M660 1180C480 1130 300 1010 200 850 95 670 80 480 190 270", side: "M0 270H209V640L232 800 270 890 330 925 430 1005 700 1142V1198H0Z" },
  { id: "right", stem: "M740 1180C920 1130 1100 1010 1200 850 1305 670 1320 480 1210 270", side: "M1400 270H1191V640L1168 800 1130 890 1070 925 970 1005 700 1142V1198H1400Z" },
];
const PARTS = [
  { id: "pillar-a", cut: "M280 258H390V690H280Z", at: 0.85 },
  { id: "pillar-b", cut: "M1008 258H1118V690H1008Z", at: 0.92 },
  { id: "page-a", cut: "M703 143V647H672L640 652 402 618V245Q530 143 700 143Z", at: 1.15 },
  { id: "page-b", cut: "M700 143V647H728L760 652 998 618V245Q870 143 700 143Z", at: 1.15 },
  { id: "ribbon", cut: "M228 785 300 760V718Q700 630 1100 718V760L1172 785 1130 892 1068 868V830Q700 760 332 830V868L270 892Z", at: 1.45 },
];
const at = (s: number) => ({ "--at": `${s}s` }) as CSSProperties;
const Picture = () => <image href={CREST} width="1400" height="1198" />;

function Branches({ prefix }: { prefix: string }) {
  return BRANCHES.map(({ id, stem, side }) => (
    <g key={id}>
      <clipPath id={`${prefix}-${id}-side`}><path d={side} /></clipPath>
      <mask id={`${prefix}-${id}`} maskUnits="userSpaceOnUse" x="0" y="0" width="1400" height="1198">
        <path className="crest-grow" pathLength="1" d={stem} fill="none" stroke="#fff" strokeWidth="290" />
      </mask>
      <g clipPath={`url(#${prefix}-${id}-side)`}><g mask={`url(#${prefix}-${id})`}><Picture /></g></g>
    </g>
  ));
}

/** Runs before the page is drawn: the opening plays once per visit, not on every page load. */
const ONCE = `try{sessionStorage.esgOpened?document.documentElement.dataset.opened="":sessionStorage.esgOpened=1}catch(e){}`;

/** Covers the site as it opens while the crest builds itself, then lifts away. CSS alone runs it, so it always clears even if scripts fail. */
export function Splash() {
  preload(CREST, { as: "image", fetchPriority: "high" });
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: ONCE }} />
      <div className="splash" aria-hidden="true">
        <div className="splash-disc">
          <svg viewBox="0 0 1400 1198">
            <Branches prefix="splash" />
            <path className="splash-field" d={SHIELD} />
            <path className="splash-line" pathLength="1" d={SHIELD} />
            {PARTS.map(({ id, cut, at: start }) => (
              <g key={id} className={`splash-part splash-${id}`} style={at(start)}>
                <clipPath id={`splash-${id}`}><path d={cut} /></clipPath>
                <g clipPath={`url(#splash-${id})`}><Picture /></g>
              </g>
            ))}
            <g className="splash-whole"><Picture /></g>
          </svg>
        </div>
      </div>
    </>
  );
}

/** Shown in place of a page that is taking a moment: the laurel keeps growing around the crest. */
export function PageLoading() {
  return (
    <div className="page-loading" role="status">
      <svg viewBox="0 0 1400 1198" aria-hidden="true">
        <clipPath id="wait-shield"><path d="M700 26 1190 90V640L1168 780 1130 890 970 1005 700 1142 430 1005 270 890 232 780 210 640V90Z" /></clipPath>
        <g opacity="0.2"><Picture /></g>
        <Branches prefix="wait" />
        <g clipPath="url(#wait-shield)"><Picture /></g>
      </svg>
      <p>Getting your page</p>
    </div>
  );
}
