import { useSceneTimeline } from '@teach-me/player';
import {
  Bear,
  Bubble,
  C,
  Card,
  Check,
  cues,
  draw,
  DrawnLine,
  Fade,
  furOf,
  hide,
  Moon,
  NightStage,
  show,
  surfacings,
  swap,
  T,
  wavePath,
  type WaveSpec,
} from '../visuals';

// One eight-hour night: waves of about 90 minutes versus about an hour.
const GROWNUP: WaveSpec = { x: 20, y: 40, width: 280, depth: 36, cycles: 5 };
const BABY: WaveSpec = { x: 20, y: 124, width: 280, depth: 36, cycles: 8 };

/** 100 babies; the first `awake` are the ones not yet sleeping six hours in a row. */
function HundredBabies({ y, awake }: { y: number; awake: number }) {
  return (
    <>
      {Array.from({ length: 100 }, (_, i) => {
        const cx = 37 + (i % 20) * 13;
        const cy = y + Math.floor(i / 20) * 10;
        return i < awake ? (
          <circle key={i} cx={cx} cy={cy} r={4.2} fill={C.sand} />
        ) : (
          <circle key={i} cx={cx} cy={cy} r={2.8} fill="none" stroke={C.moon} strokeWidth={1.2} />
        );
      })}
    </>
  );
}

function CribFromAbove() {
  return (
    <g>
      <rect x={30} y={14} width={110} height={152} rx={8} fill="#a8795a" />
      <rect x={38} y={22} width={94} height={136} rx={4} fill={C.cream} />
      {/* On the back, face up, arms out, in a sleep sack. */}
      <g stroke={furOf('pip')} strokeWidth={10} strokeLinecap="round">
        <path d="M74 86 L56 76 M96 86 L114 76" />
      </g>
      <path
        d="M72 82 Q85 76 98 82 L106 136 Q106 146 96 146 H74 Q64 146 64 136 Z"
        fill={C.moon}
        stroke={C.line}
      />
      <path d="M85 84 V142" stroke={C.line} strokeWidth={1.5} strokeDasharray="3 3" />
      <Bear who="pip" mood="asleep" x={85} y={60} s={0.95} />
    </g>
  );
}

function CrawlingPip() {
  return (
    <g>
      <g stroke={furOf('pip')} strokeWidth={10} strokeLinecap="round">
        <path d="M48 128 V145 M62 130 L66 145 M88 130 V145 M98 128 L104 145" />
      </g>
      <ellipse cx={72} cy={122} rx={34} ry={17} fill={furOf('pip')} />
      <Bear who="pip" mood="happy" x={112} y={106} s={0.95} />
    </g>
  );
}

export function NightWavesAnimation() {
  const ref = useSceneTimeline<SVGSVGElement>((tl, segments, { reducedMotion }) => {
    const at = cues(segments);

    draw(tl, '.wave-grownup', at('draw-waves', 'We travel'), reducedMotion ? 0.1 : 4);
    show(tl, '.hint-deep', at('draw-waves', 'deep sleep'));
    show(tl, '.hint-surface', at('draw-waves', 'near the surface'));
    hide(tl, '.hint-surface', at('surface'));
    show(tl, '.len-grownup', at('surface', undefined, 0.3));
    tl.to(
      '.dot-grownup',
      { opacity: 1, duration: 0.3, stagger: 0.3 },
      at('surface', 'You surface'),
    );

    hide(tl, '.sleeper', at('baby-waves'));
    show(tl, '.baby', at('baby-waves', undefined, 0.3));
    draw(tl, '.wave-baby', at('baby-waves', undefined, 0.3), reducedMotion ? 0.1 : 2.6);
    tl.to(
      '.dot-baby',
      { opacity: 1, duration: 0.3, stagger: 0.2 },
      at('baby-waves', 'more visits'),
    );
    show(tl, '.drifts', at('pip-calls', 'drifts'));
    show(tl, '.calls', at('pip-calls', 'checks'));

    swap(tl, '.waves', '.count', at('count-babies'));
    show(tl, '.six', at('count-babies', 'more than a third'));
    show(tl, '.twelve', at('count-babies', 'At twelve'));
    hide(tl, '.count-note', at('no-link'));
    show(tl, '.no-link', at('no-link', undefined, 0.3));

    swap(tl, '.count', '.skills', at('new-thought'));
    if (!reducedMotion) {
      tl.fromTo(
        '.crawler',
        { x: -34 },
        { x: 0, duration: 3.2, ease: 'steps(7)' },
        at('new-thought', undefined, 0.5),
      );
    }
    show(tl, '.thought', at('new-thought', 'big new thought'));
    show(tl, '.you', at('new-thought', 'you still'));

    swap(tl, '.skills', '.crib', at('safe-crib'));
    show(tl, '.on-back', at('safe-crib', 'on the back'));
    show(tl, '.firm', at('safe-crib', 'on a firm'));
    show(tl, '.empty', at('safe-crib', 'nothing else'));
    show(tl, '.rolls', at('safe-crib', 'Once'));

    swap(tl, '.crib', '.feeds', at('sleepy-feeds'));
    show(tl, '.feed-sofa', at('sleepy-feeds', 'a sofa'));
    show(tl, '.feed-bed', at('sleepy-feeds', 'An adult bed'));
    show(tl, '.feed-crib', at('sleepy-feeds', 'As soon'));
  });

  return (
    <NightStage
      ref={ref}
      label="Sleep drawn as waves: about five long ones for a grown-up, about eight shorter ones for a baby, who calls out at one of the surfacings. In 100 babies, 38 at six months and 28 at twelve months don't yet sleep six hours in a row. A safe crib: baby on the back, firm flat surface, nothing else inside."
    >
      <g className="waves">
        <T x={20} y={26} anchor="start" fontWeight={700}>
          Grown-up
        </T>
        <path d="M20 40 H300" stroke={C.line} strokeDasharray="3 4" />
        <Fade className="hint-surface">
          <T x={300} y={26} anchor="end" fill={C.soft}>
            near the surface
          </T>
        </Fade>
        <Fade className="hint-deep">
          <T x={300} y={84} anchor="end" fill={C.soft}>
            deep sleep is down here
          </T>
        </Fade>
        <Fade className="len-grownup">
          <T x={300} y={26} anchor="end" fill={C.soft}>
            one wave: very roughly 90 min
          </T>
        </Fade>
        <DrawnLine className="wave-grownup" d={wavePath(GROWNUP)} stroke={C.moon} />
        {surfacings(GROWNUP).map((cx) => (
          <circle
            key={cx}
            className="dot-grownup"
            opacity={0}
            cx={cx}
            cy={GROWNUP.y}
            r={4}
            fill={C.cream}
          />
        ))}
        <g className="sleeper">
          <Bear who="grownup" mood="asleep" x={160} y={136} s={1.4} />
          <T x={200} y={112} anchor="start" size={14} fill={C.soft} fontStyle="italic">
            zzz
          </T>
        </g>
        <Fade className="baby">
          <T x={20} y={110} anchor="start" fontWeight={700}>
            Pip
          </T>
          <T x={300} y={110} anchor="end" fill={C.soft}>
            about an hour
          </T>
          <path d="M20 124 H300" stroke={C.line} strokeDasharray="3 4" />
          <DrawnLine className="wave-baby" d={wavePath(BABY)} stroke={C.sand} />
          {surfacings(BABY).map((cx) => (
            <circle
              key={cx}
              className="dot-baby"
              opacity={0}
              cx={cx}
              cy={BABY.y}
              r={4}
              fill={C.cream}
            />
          ))}
        </Fade>
        <Fade className="drifts">
          <T x={90} y={116} fill={C.soft} fontStyle="italic">
            zzz
          </T>
        </Fade>
        <Fade className="calls">
          <Bubble x={160} y={103} w={62} text="HELLO?!" />
        </Fade>
      </g>

      <Fade className="count">
        <Fade className="six">
          <T x={32} y={24} anchor="start" fontWeight={700}>
            At 6 months: 38 in 100
          </T>
          <HundredBabies y={36} awake={38} />
        </Fade>
        <Fade className="twelve">
          <T x={32} y={98} anchor="start" fontWeight={700}>
            At 12 months: 28 in 100
          </T>
          <HundredBabies y={110} awake={28} />
        </Fade>
        <g className="count-note">
          <circle cx={37} cy={168} r={4.2} fill={C.sand} />
          <T x={46} y={172} anchor="start" fill={C.sand}>
            not yet sleeping 6 hours in a row
          </T>
        </g>
        <Fade className="no-link">
          <Check x={34} y={168} />
          <T x={52} y={172} anchor="start" fill={C.mint} fontWeight={600}>
            No link found with development
          </T>
        </Fade>
      </Fade>

      <Fade className="skills">
        <path d="M0 149 H320 V180 H0 Z" fill={C.panel} />
        <g className="crawler">
          <CrawlingPip />
        </g>
        <Fade className="thought">
          <circle cx={148} cy={84} r={4} fill={C.cream} />
          <circle cx={163} cy={74} r={6} fill={C.cream} />
          <ellipse cx={232} cy={60} rx={62} ry={44} fill={C.cream} />
        </Fade>
        <Fade className="you">
          <Bear who="grownup" mood="happy" x={232} y={60} s={1.25} />
        </Fade>
      </Fade>

      <Fade className="crib">
        <CribFromAbove />
        <Fade className="on-back">
          <Check x={158} y={42} />
          <T x={178} y={46} anchor="start">
            On the back
          </T>
        </Fade>
        <Fade className="firm">
          <Check x={158} y={68} />
          <T x={178} y={72} anchor="start">
            Firm, flat surface
          </T>
        </Fade>
        <Fade className="empty">
          <Check x={158} y={94} />
          <T x={178} y={98} anchor="start">
            Nothing else inside
          </T>
        </Fade>
        <Fade className="rolls">
          <T x={158} y={130} anchor="start" fill={C.soft}>
            Rolls easily both ways?
          </T>
          <T x={158} y={146} anchor="start" fill={C.soft}>
            Can stay how they settle
          </T>
        </Fade>
      </Fade>

      <Fade className="feeds">
        <T x={160} y={26} size={14} fontWeight={700}>
          If you might nod off
        </T>
        <Fade className="feed-sofa">
          <Card x={10} y={40} w={96} h={126} />
          <g fill={C.coral}>
            <rect x={28} y={62} width={60} height={26} rx={8} />
            <rect x={20} y={74} width={14} height={28} rx={6} />
            <rect x={82} y={74} width={14} height={28} rx={6} />
            <rect x={30} y={86} width={56} height={14} rx={3} opacity={0.75} />
          </g>
          <T x={58} y={124}>
            Sofa, armchair
          </T>
          <T x={58} y={142} fill={C.coral} fontWeight={700}>
            most risky
          </T>
        </Fade>
        <Fade className="feed-bed">
          <Card x={112} y={40} w={96} h={126} />
          <rect x={126} y={60} width={5} height={42} rx={2} fill={C.soft} />
          <rect x={189} y={76} width={5} height={26} rx={2} fill={C.soft} />
          <rect x={130} y={82} width={60} height={13} rx={2} fill={C.cream} />
          <T x={160} y={124}>
            Cleared bed
          </T>
          <T x={160} y={142} fill={C.sand} fontWeight={700}>
            less risky, still
          </T>
          <T x={160} y={156} fill={C.sand} fontWeight={700}>
            not advised
          </T>
        </Fade>
        <Fade className="feed-crib">
          <Card x={214} y={40} w={96} h={126} />
          <g stroke={C.mint} strokeWidth={3} strokeLinecap="round">
            <path d="M234 58 V102 M290 58 V102 M234 66 H290 M234 92 H290" />
            <path d="M245 66 V92 M256 66 V92 M268 66 V92 M279 66 V92" strokeWidth={2} />
          </g>
          <T x={262} y={124}>
            Then: own crib
          </T>
          <T x={262} y={142} fill={C.mint} fontWeight={700}>
            safest
          </T>
        </Fade>
        <Moon x={300} y={20} r={8} />
      </Fade>
    </NightStage>
  );
}
