import { useSceneTimeline } from '@teach-me/player';
import {
  Bear,
  Bed,
  Book,
  Bubble,
  C,
  Card,
  Check,
  cues,
  Fade,
  hide,
  NightStage,
  Pajamas,
  show,
  swap,
  T,
  wavePath,
} from '../visuals';

const hourX = (h: number) => 92 + (h - 10) * 34;

function RangeBar({
  y,
  label,
  from,
  to,
  fill,
}: {
  y: number;
  label: string;
  from: number;
  to: number;
  fill: string;
}) {
  return (
    <>
      <T x={14} y={y + 15} anchor="start">
        {label}
      </T>
      <rect x={hourX(from)} y={y} width={hourX(to) - hourX(from)} height={22} rx={11} fill={fill} />
      <T x={(hourX(from) + hourX(to)) / 2} y={y + 15.5} fill={C.deep} fontWeight={700}>
        {from} to {to} h
      </T>
    </>
  );
}

const NAP_X = 86;
const NAP_W = 170;

function NapBar({ y, label, value, className }: NapBarProps) {
  return (
    <>
      <T x={20} y={y + 14} anchor="start">
        {label}
      </T>
      <rect x={NAP_X} y={y} width={NAP_W} height={20} rx={10} fill={C.deep} stroke={C.line} />
      <rect className={className} x={NAP_X} y={y} width={0} height={20} rx={10} fill={C.sand} />
      <T x={NAP_X + NAP_W + 8} y={y + 14} anchor="start" fontWeight={700}>
        {value}%
      </T>
    </>
  );
}
interface NapBarProps {
  y: number;
  label: string;
  value: number;
  className: string;
}

export function ThreeAgesAnimation() {
  const ref = useSceneTimeline<SVGSVGElement>((tl, segments, { reducedMotion }) => {
    const at = cues(segments);

    show(tl, '.range-baby', at('sleep-ranges', 'For babies'));
    show(tl, '.range-toddler', at('sleep-ranges', 'For babies', 2));
    show(tl, '.range-big', at('sleep-ranges', 'For three'));
    show(tl, '.typical', at('wide-bars', 'Two children'));

    swap(tl, '.ranges', '.naps', at('nap-fades'));
    const grow = reducedMotion ? 0.1 : 1.2;
    tl.to(
      '.nap-three',
      { attr: { width: NAP_W * 0.33 }, duration: grow },
      at('nap-fades', 'about a third'),
    );
    tl.to(
      '.nap-five',
      { attr: { width: NAP_W * 0.94 }, duration: grow },
      at('nap-fades', 'By five'),
    );
    show(tl, '.tuesday', at('nap-fades', 'too much'));
    show(tl, '.wednesday', at('nap-fades', 'badly missed'));

    swap(tl, '.naps', '.stalling', at('one-more'));
    show(tl, '.ask-story', at('one-more', 'One more story'));
    show(tl, '.ask-water', at('one-more', 'One more sip'));
    show(tl, '.ask-pajamas', at('one-more', 'The other'));

    swap(tl, '.stalling', '.choices', at('tiny-choices'));
    show(tl, '.pick-pajamas', at('tiny-choices', 'Which pajamas'));
    show(tl, '.pick-book', at('tiny-choices', 'Which book'));
    show(tl, '.no-vote', at('tiny-choices', 'Bedtime itself'));

    swap(tl, '.choices', '.imagination', at('dragon'));
    show(tl, '.the-dragon', at('dragon', 'Now something'), 0.8);
    // Reduced motion only shows where a segment ends, so the dragon stays or it'd never be seen.
    if (!reducedMotion) hide(tl, '.the-dragon', at('dragon', "even when the dragon isn't"), 0.9);

    swap(tl, '.imagination', '.night', at('nightmare'));
    show(tl, '.zone-late', at('nightmare', 'second half'));
    show(tl, '.card-nightmare', at('nightmare', 'Moss wakes'));
    show(tl, '.zone-early', at('night-terror', 'usually come'));
    show(tl, '.card-terror', at('night-terror', 'A child may'));
  });

  return (
    <NightStage
      ref={ref}
      label="Recommended sleep per 24 hours as wide bars: 12 to 16 hours for babies from 4 months, 11 to 14 at 1 to 2 years, 10 to 13 at 3 to 5 years. About 33 percent of children have stopped napping by three, 94 percent by five. Juniper asks for more story and water. Moss sees a dragon in the curtain. Night terrors come early in the night, nightmares late."
    >
      <g className="ranges">
        <T x={160} y={24} size={13} fontWeight={700}>
          Recommended sleep in 24 hours, with naps
        </T>
        <Fade className="range-baby">
          <RangeBar y={40} label="4–12 months" from={12} to={16} fill={C.moon} />
        </Fade>
        <Fade className="range-toddler">
          <RangeBar y={72} label="1–2 years" from={11} to={14} fill={C.soft} />
        </Fade>
        <Fade className="range-big">
          <RangeBar y={104} label="3–5 years" from={10} to={13} fill={C.sand} />
        </Fade>
        <Fade className="typical">
          <path
            d={`M${hourX(10) + 6} 130 v6 H${hourX(13) - 6} v-6`}
            fill="none"
            stroke={C.cream}
            strokeWidth={1.5}
          />
          <Bear who="juniper" mood="happy" x={hourX(10) - 10} y={152} s={0.7} />
          <Bear who="moss" mood="happy" x={hourX(13) + 10} y={152} s={0.7} />
          <T x={(hourX(10) + hourX(13)) / 2} y={156} fill={C.mint} fontWeight={700}>
            both typical
          </T>
        </Fade>
      </g>

      <Fade className="naps">
        <T x={160} y={26} size={14} fontWeight={700}>
          Have stopped napping
        </T>
        <NapBar y={42} label="By age 3" value={33} className="nap-three" />
        <NapBar y={72} label="By age 5" value={94} className="nap-five" />
        <Fade className="tuesday">
          <Card x={20} y={108} w={134} h={56} />
          <Bear who="juniper" mood="awake" x={46} y={137} s={0.8} />
          <T x={72} y={132} anchor="start" fontWeight={700}>
            Tuesday
          </T>
          <T x={72} y={148} anchor="start" fill={C.soft}>
            wide awake
          </T>
        </Fade>
        <Fade className="wednesday">
          <Card x={166} y={108} w={134} h={56} />
          <Bear who="juniper" mood="crying" x={192} y={137} s={0.8} />
          <T x={218} y={132} anchor="start" fontWeight={700}>
            Wednesday
          </T>
          <T x={218} y={148} anchor="start" fill={C.soft}>
            missed it
          </T>
        </Fade>
      </Fade>

      <Fade className="stalling">
        <path d="M0 158 H320 V180 H0 Z" fill={C.panel} />
        <Bed x={92} y={136} blanket={C.moon} />
        <Bear who="juniper" mood="happy" x={122} y={112} s={1.1} />
        <Fade className="ask-story">
          <Bubble x={76} y={62} w={104} text="One more story!" tail={28} />
        </Fade>
        <Fade className="ask-water">
          <Bubble x={176} y={34} w={82} text="And water!" tail={-26} />
        </Fade>
        <Fade className="ask-pajamas">
          <Bubble x={228} y={74} w={142} text="Not THESE pajamas!" tail={-54} />
        </Fade>
      </Fade>

      <Fade className="choices">
        <Fade className="pick-pajamas">
          <Card x={20} y={18} w={134} h={104} />
          <T x={87} y={40} fontWeight={700}>
            Which pajamas?
          </T>
          <Pajamas x={56} y={76} pattern="stars" fill={C.sand} />
          <Pajamas x={116} y={76} pattern="stripes" fill={C.mint} />
          <Check x={51} y={108} />
        </Fade>
        <Fade className="pick-book">
          <Card x={166} y={18} w={134} h={104} />
          <T x={233} y={40} fontWeight={700}>
            Which book?
          </T>
          <Book x={203} y={76} />
          <Book x={263} y={76} />
          <T x={263} y={114} fill={C.soft}>
            this, again
          </T>
          <Check x={198} y={108} />
        </Fade>
        <Fade className="no-vote">
          <rect x={60} y={136} width={200} height={28} rx={14} fill={C.cream} />
          <T x={160} y={154.5} size={13} fill={C.deep} fontWeight={700}>
            Bedtime: not on the ballot
          </T>
        </Fade>
      </Fade>

      <Fade className="imagination">
        <path d="M0 158 H320 V180 H0 Z" fill={C.panel} />
        <rect x={34} y={26} width={96} height={84} rx={3} fill={C.deep} stroke={C.line} />
        <Fade className="the-dragon">
          <path
            d="M44 110 Q40 76 58 66 L54 46 L68 58 L76 42 L84 58 L98 48 L94 68 Q116 76 118 110 Z"
            fill="#4b9a7c"
          />
          <ellipse cx={69} cy={74} rx={5.5} ry={7} fill={C.cream} />
          <ellipse cx={87} cy={74} rx={5.5} ry={7} fill={C.cream} />
          <circle cx={71} cy={76} r={2.4} fill={C.deep} />
          <circle cx={89} cy={76} r={2.4} fill={C.deep} />
          <path
            d="M62 92 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6"
            fill="none"
            stroke={C.cream}
            strokeWidth={2}
          />
        </Fade>
        <path d="M26 20 H62 Q54 66 60 126 H26 Z" fill="#7c5f94" />
        <path d="M138 20 H102 Q110 66 104 126 H138 Z" fill="#7c5f94" />
        <path
          d="M38 22 Q36 70 39 124 M50 22 Q46 70 50 124 M126 22 Q128 70 125 124 M114 22 Q118 70 114 124"
          stroke="#5f4676"
          strokeWidth={2}
          fill="none"
        />
        <path d="M20 20 H144" stroke={C.soft} strokeWidth={4} strokeLinecap="round" />
        <Bed x={172} y={136} blanket={C.sand} />
        <Bear who="moss" mood="awake" x={202} y={110} s={1.1} />
      </Fade>

      <Fade className="night">
        <Fade className="zone-early">
          <rect x={20} y={28} width={104} height={54} rx={6} fill={C.coral} opacity={0.3} />
          <T x={26} y={22} anchor="start" fill={C.coral} fontWeight={700}>
            usually early
          </T>
        </Fade>
        <Fade className="zone-late">
          <rect x={160} y={28} width={140} height={54} rx={6} fill={C.moon} opacity={0.25} />
          <T x={294} y={22} anchor="end" fill={C.moon} fontWeight={700}>
            second half
          </T>
        </Fade>
        <path
          d={wavePath({ x: 20, y: 34, width: 280, depth: 42, cycles: 6 })}
          fill="none"
          stroke={C.cream}
          strokeWidth={2}
        />
        <Fade className="card-terror">
          <Card x={10} y={92} w={146} h={80} />
          <Bear who="moss" mood="wild" x={32} y={132} s={0.72} />
          <T x={54} y={112} anchor="start" size={13} fontWeight={700}>
            Night terror
          </T>
          <T x={54} y={130} anchor="start" fill={C.soft}>
            not really awake
          </T>
          <T x={54} y={146} anchor="start" fill={C.soft}>
            won’t remember
          </T>
          <T x={54} y={162} anchor="start" fill={C.coral}>
            keep them safe
          </T>
        </Fade>
        <Fade className="card-nightmare">
          <Card x={164} y={92} w={146} h={80} />
          <Bear who="moss" mood="crying" x={186} y={132} s={0.72} />
          <T x={208} y={112} anchor="start" size={13} fontWeight={700}>
            Nightmare
          </T>
          <T x={208} y={130} anchor="start" fill={C.soft}>
            wakes up
          </T>
          <T x={208} y={146} anchor="start" fill={C.soft}>
            remembers
          </T>
          <T x={208} y={162} anchor="start" fill={C.moon}>
            comfort helps
          </T>
        </Fade>
      </Fade>
    </NightStage>
  );
}
