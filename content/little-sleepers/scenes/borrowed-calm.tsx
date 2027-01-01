import type { ReactNode } from 'react';
import { useSceneTimeline } from '@teach-me/player';
import {
  Bear,
  Book,
  Bubble,
  C,
  Card,
  cues,
  draw,
  DrawnLine,
  Fade,
  furOf,
  hide,
  Moon,
  NightStage,
  Pajamas,
  show,
  Sock,
  swap,
  T,
  type Who,
} from '../visuals';

const STEPS: readonly { label: string; icon: ReactNode }[] = [
  {
    label: 'Bath',
    icon: (
      <g>
        <path d="M-22 -2 H22 Q21 16 10 16 H-10 Q-21 16 -22 -2 Z" fill={C.cream} />
        <circle cx={-10} cy={-7} r={5} fill={C.day} />
        <circle cx={0} cy={-11} r={6.5} fill={C.soft} />
        <circle cx={11} cy={-7} r={5} fill={C.day} />
      </g>
    ),
  },
  { label: 'Pajamas', icon: <Pajamas x={0} y={0} pattern="stars" fill={C.sand} /> },
  { label: 'Book', icon: <Book x={0} y={0} /> },
  {
    label: 'Song',
    icon: (
      <g fill={C.mint} stroke={C.mint} strokeWidth={2.5}>
        <ellipse cx={-9} cy={11} rx={5} ry={3.8} />
        <ellipse cx={10} cy={7} rx={5} ry={3.8} />
        <path d="M-4 11 V-11 L15 -15 V7" fill="none" />
      </g>
    ),
  },
];

const stepX = (i: number) => 46 + i * 76;

function Lamp({ x, bright }: { x: number; bright: boolean }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path
        d="M-16 66 L-46 128 H46 L16 66 Z"
        fill={bright ? '#fff3c4' : C.sand}
        opacity={bright ? 0.85 : 0.18}
      />
      <path d="M-11 44 H11 L18 66 H-18 Z" fill={bright ? '#fff3c4' : C.sand} />
      <path d="M0 66 V128 M-12 128 H12" stroke={C.soft} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

const LANES: readonly { who: Who; y: number }[] = [
  { who: 'pip', y: 34 },
  { who: 'juniper', y: 80 },
  { who: 'moss', y: 126 },
];

function Block({
  x,
  y,
  w,
  h = 30,
  label,
  fill,
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  label: string;
  fill: string;
}) {
  return (
    <>
      <rect x={x} y={y} width={w} height={h} rx={6} fill={fill} />
      <T x={x + w / 2} y={y + h / 2 + 4} fill={C.deep} fontWeight={600}>
        {label}
      </T>
    </>
  );
}

// Two minutes of breathing: the small bear's line starts ragged and ends up following the big one.
const CALM_LINE = 'M28 0 q14 -16 28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0';
const RAGGED_TO_CALM =
  'M28 0 l5 -18 l6 30 l6 -32 l7 34 l6 -28 l7 26 l6 -22 l7 18 l6 -14 l7 10 q7 -12 14 -4 t21 0 q14 -16 28 0 t28 0 t28 0 t28 0 t28 0 q7 15 13 13';

export function BorrowedCalmAnimation() {
  const ref = useSceneTimeline<SVGSVGElement>((tl, segments, { reducedMotion }) => {
    const at = cues(segments);

    tl.to(
      '.step',
      { opacity: 1, duration: 0.5, stagger: 0.7 },
      at('dull-idea', 'the same few things'),
    );

    swap(tl, '.routine', '.nights', at('more-nights'));
    tl.to(
      '.lit-moon',
      { opacity: 1, duration: 0.4, stagger: 0.45 },
      at('more-nights', 'the more nights'),
    );
    draw(tl, '.better', at('more-nights', 'the more nights'), reducedMotion ? 0.1 : 3.4);
    show(tl, '.better-label', at('more-nights', 'better children'));
    show(tl, '.some-count', at('more-nights', 'But some'));

    swap(tl, '.nights', '.light', at('dim-lights'));
    show(tl, '.bright-side', at('dim-lights', 'In a small study'));

    swap(tl, '.light', '.breath', at('share-breath'));
    draw(tl, '.line-big', at('share-breath', 'Small children'), reducedMotion ? 0.1 : 7);
    draw(tl, '.line-small', at('share-breath', 'Small children'), reducedMotion ? 0.1 : 7);

    swap(tl, '.breath', '.floor', at('calm-enough'));
    show(tl, '.sock-drama', at('calm-enough', 'the person'));

    swap(tl, '.floor', '.lanes', at('three-at-once'));
    show(tl, '.need-pip', at('three-at-once', 'Pip is'));
    show(tl, '.need-juniper', at('three-at-once', 'Juniper needs'));
    show(tl, '.need-moss', at('three-at-once', 'Moss needs'));
    show(tl, '.one-of-you', at('three-at-once', "It's three"));

    hide(tl, '.clash', at('overlap'));
    show(tl, '.shared', at('overlap', 'one book'));
    show(tl, '.peel-pip', at('overlap', 'then peel'));
    show(tl, '.peel-juniper', at('overlap', 'then peel', 0.8));
    show(tl, '.peel-moss', at('overlap', 'then peel', 1.6));
    show(tl, '.audio', at('overlap', 'audiobook'));
    show(tl, '.asleep-pip', at('overlap', 'then peel', 0.6));
    show(tl, '.asleep-juniper', at('overlap', 'then peel', 1.4));
    show(tl, '.asleep-moss', at('overlap', 'then peel', 2.2));
  });

  return (
    <NightStage
      ref={ref}
      label="Bath, pajamas, book and song in a row. More nights with a routine go with better sleep, on average. Bright light holds melatonin back. A grown-up bear and a small bear whose ragged breathing line settles to match. Three bedtimes colliding, then rearranged: one shared book, then one cub at a time."
    >
      <g className="routine">
        <T x={160} y={40} size={14} fontWeight={700}>
          Same few things, same order
        </T>
        {STEPS.map((s, i) => (
          <g key={s.label} className="step" opacity={0}>
            <Card x={stepX(i) - 32} y={58} w={64} h={78} />
            <g transform={`translate(${stepX(i)} 92)`}>{s.icon}</g>
            <T x={stepX(i)} y={128}>
              {s.label}
            </T>
            {i > 0 && (
              <path
                d={`M${stepX(i) - 41} 92 l5 5 l-5 5`}
                fill="none"
                stroke={C.soft}
                strokeWidth={2}
                strokeLinecap="round"
              />
            )}
          </g>
        ))}
      </g>

      <Fade className="nights">
        <T x={160} y={24} size={14} fontWeight={700}>
          Nights a week with a routine
        </T>
        {Array.from({ length: 7 }, (_, i) => (
          <g key={i}>
            <circle cx={40 + i * 40} cy={54} r={14} fill={C.deep} stroke={C.line} />
            <g className="lit-moon" opacity={0}>
              <Moon x={43 + i * 40} y={54} r={9} fill={C.sand} />
            </g>
          </g>
        ))}
        <path d="M26 148 H294" stroke={C.line} />
        <DrawnLine className="better" d="M40 140 L280 92" stroke={C.mint} width={4} />
        <Fade className="better-label">
          <T x={40} y={98} anchor="start" fill={C.mint} fontWeight={700}>
            better sleep, on average
          </T>
        </Fade>
        <Fade className="some-count">
          <T x={160} y={168} fill={C.soft}>
            Not all or nothing. Some nights count.
          </T>
        </Fade>
      </Fade>

      <Fade className="light">
        <T x={88} y={28} fontWeight={700} size={13}>
          Dim evening
        </T>
        <Lamp x={88} bright={false} />
        <rect x={36} y={140} width={104} height={12} rx={6} fill={C.deep} stroke={C.line} />
        <rect x={36} y={140} width={104} height={12} rx={6} fill={C.moon} />
        <T x={88} y={169} fill={C.moon}>
          melatonin
        </T>
        <Fade className="bright-side">
          <T x={232} y={28} fontWeight={700} size={13}>
            Very bright light
          </T>
          <Lamp x={232} bright />
          <rect x={180} y={140} width={104} height={12} rx={6} fill={C.deep} stroke={C.line} />
          <rect x={180} y={140} width={13} height={12} rx={6} fill={C.moon} />
          <T x={232} y={169} fill={C.moon}>
            held back
          </T>
        </Fade>
      </Fade>

      <Fade className="breath">
        <Bear who="grownup" mood="asleep" x={112} y={54} s={1.5} />
        <Bear who="juniper" mood="happy" x={196} y={64} s={1.1} />
        <g transform="translate(0 122)">
          <DrawnLine className="line-big" d={CALM_LINE} stroke={C.moon} width={3} />
        </g>
        <g transform="translate(0 152)">
          <DrawnLine className="line-small" d={RAGGED_TO_CALM} stroke={C.sand} width={3} />
        </g>
        <T x={286} y={126} anchor="start" fill={C.moon}>
          you
        </T>
        <T x={286} y={156} anchor="start" fill={C.sand}>
          them
        </T>
      </Fade>

      <Fade className="floor">
        <path d="M0 136 H320 V180 H0 Z" fill={C.panel} />
        <ellipse cx={82} cy={138} rx={24} ry={30} fill={furOf('grownup')} />
        <Bear who="grownup" mood="worn" x={82} y={86} s={1.4} />
        <Fade className="sock-drama">
          <g stroke={furOf('juniper')} strokeWidth={11} strokeLinecap="round">
            <path d="M230 146 L244 128 M262 146 L282 136 M262 152 L284 158" />
          </g>
          <ellipse cx={238} cy={150} rx={32} ry={14} fill={furOf('juniper')} />
          <Bear who="juniper" mood="crying" x={196} y={144} s={1} rotate={-80} />
          <Sock x={294} y={116} s={1.2} />
          <Bubble x={206} y={92} w={134} text="It has a BUMP in it!" tail={-8} />
        </Fade>
      </Fade>

      <Fade className="lanes">
        {LANES.map(({ who, y }) => (
          <g key={who}>
            <rect x={48} y={y - 4} width={262} height={38} rx={8} fill={C.panel} />
            <Bear who={who} mood={who === 'moss' ? 'awake' : 'grumpy'} x={25} y={y + 16} s={0.75} />
            <Fade className={`asleep-${who}`}>
              <Bear who={who} mood="asleep" x={25} y={y + 16} s={0.75} />
            </Fade>
          </g>
        ))}
        <T x={52} y={20} anchor="start" fill={C.soft}>
          early evening
        </T>
        <T x={308} y={20} anchor="end" fill={C.soft}>
          later
        </T>
        <g className="clash">
          <Fade className="need-pip">
            <Block x={92} y={34} w={120} label="done. DONE." fill={C.coral} />
          </Fade>
          <Fade className="need-juniper">
            <Block x={104} y={80} w={130} label="the last word" fill={C.sand} />
          </Fade>
          <Fade className="need-moss">
            <Block x={98} y={126} w={130} label="curtain check" fill={C.moon} />
          </Fade>
          <Fade className="one-of-you">
            <Bear who="grownup" mood="worn" x={274} y={94} s={1.15} />
            <T x={274} y={134} fontWeight={700}>
              one you
            </T>
          </Fade>
        </g>
        <Fade className="shared">
          <rect x={54} y={34} width={66} height={122} rx={6} fill={C.mint} />
          <Book x={87} y={82} />
          <T x={87} y={116} fill={C.deep} fontWeight={600}>
            one book
          </T>
        </Fade>
        <Fade className="peel-pip">
          <Block x={126} y={34} w={56} label="settle" fill={C.coral} />
        </Fade>
        <Fade className="peel-juniper">
          <Block x={188} y={80} w={56} label="settle" fill={C.sand} />
        </Fade>
        <Fade className="peel-moss">
          <Block x={250} y={126} w={56} label="settle" fill={C.moon} />
        </Fade>
        <Fade className="audio">
          <rect
            x={126}
            y={126}
            width={118}
            height={30}
            rx={6}
            fill={C.deep}
            stroke={C.moon}
            strokeDasharray="4 3"
          />
          <T x={185} y={145} fill={C.moon}>
            audiobook
          </T>
        </Fade>
      </Fade>
    </NightStage>
  );
}
