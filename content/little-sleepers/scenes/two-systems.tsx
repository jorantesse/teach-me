import { useSceneTimeline } from '@teach-me/player';
import {
  Bear,
  Bubble,
  C,
  cues,
  draw,
  DrawnLine,
  Fade,
  hide,
  Jar,
  Moon,
  NightStage,
  sandLevel,
  show,
  swap,
  T,
} from '../visuals';

/** Body clock as a round window: daytime or night. `dayClass` fades the daytime layer. */
function SkyDisc({ x, y, r, dayClass }: { x: number; y: number; r: number; dayClass: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill={C.deep} />
      <Moon x={4} y={0} r={r * 0.5} />
      <circle cx={-r * 0.5} cy={-r * 0.45} r={1.3} fill={C.cream} />
      <circle cx={r * 0.55} cy={r * 0.5} r={1.3} fill={C.cream} />
      <g className={dayClass} opacity={0}>
        <circle r={r} fill={C.day} />
        <circle r={r * 0.4} fill={C.sand} />
        {Array.from({ length: 8 }, (_, i) => (
          <path
            key={i}
            transform={`rotate(${i * 45})`}
            d={`M0 ${-r * 0.55} V${-r * 0.75}`}
            stroke={C.sand}
            strokeWidth={3}
            strokeLinecap="round"
          />
        ))}
      </g>
      <circle r={r} fill="none" stroke={C.soft} strokeWidth={2} />
    </g>
  );
}

function Puzzle({ x, y, done }: { x: number; y: number; done: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-17} y={-17} width={16} height={16} rx={2} fill={C.mint} />
      <rect x={1} y={-17} width={16} height={16} rx={2} fill={C.sand} />
      <rect x={-17} y={1} width={16} height={16} rx={2} fill={C.moon} />
      <rect
        x={done ? 1 : 24}
        y={done ? 1 : 6}
        width={16}
        height={16}
        rx={2}
        fill={C.coral}
        transform={done ? undefined : 'rotate(18 32 14)'}
      />
    </g>
  );
}

export function TwoSystemsAnimation() {
  const ref = useSceneTimeline<SVGSVGElement>((tl, segments, { reducedMotion }) => {
    const at = cues(segments);

    // The cast
    show(tl, '.pip', at('meet-bears', 'Pip is'));
    show(tl, '.juniper', at('meet-bears', 'Juniper is'));
    show(tl, '.moss', at('meet-bears', 'Moss is'));
    show(tl, '.say-pip', at('long-meeting', 'very long'));
    show(tl, '.say-juniper', at('long-meeting', 'meeting'));
    show(tl, '.say-moss', at('long-meeting', 'nobody'));

    // Sleep pressure
    swap(tl, '.cast', '.jars', at('fill-jar'));
    show(tl, '.note-fill', at('fill-jar', 'fills'));
    tl.to(
      '.sand-big',
      { ...sandLevel(0.95), duration: 1.8, ease: 'none' },
      at('fill-jar', 'fills'),
    );
    show(tl, '.note-empty', at('fill-jar', 'empties'));
    tl.to(
      '.sand-big',
      { ...sandLevel(0.08), duration: 1.4, ease: 'none' },
      at('fill-jar', 'empties', 0.3),
    );
    hide(tl, '.notes', at('small-jar'));
    show(tl, '.little', at('small-jar', undefined, 0.2));
    tl.to(
      '.sand-small',
      { ...sandLevel(1), duration: 4, ease: 'none' },
      at('small-jar', 'fill up'),
    );
    tl.to(
      '.sand-big',
      { ...sandLevel(0.45), duration: 4, ease: 'none' },
      at('small-jar', 'fill up'),
    );
    show(tl, '.cup', at('small-jar', 'tears'));

    // Body clock
    swap(tl, '.jars', '.clock', at('body-clock'));
    const dusk = at('body-clock', 'In the evening', -1);
    if (!reducedMotion) {
      tl.to('.sun', { attr: { cy: 150 }, duration: 3, ease: 'power1.in' }, dusk);
      tl.to('.rising-moon', { y: -34, duration: 3, ease: 'power1.out' }, dusk + 0.6);
    } else {
      hide(tl, '.sun', dusk);
      tl.set('.rising-moon', { y: -34 }, dusk);
    }
    tl.to('.daylight', { opacity: 0, duration: 2.6 }, dusk + 0.3);
    show(tl, '.rising-moon', dusk + 0.6, 1.5);
    draw(tl, '.melatonin', at('body-clock', 'melatonin'), 2);
    show(tl, '.melatonin-label', at('body-clock', 'melatonin'));

    // Lining up, too early, too late
    swap(tl, '.clock', '.pair', at('line-up'));
    show(tl, '.v-lined', at('line-up', 'a full jar'));
    show(tl, '.bear-asleep', at('line-up', undefined, 0.3));

    tl.to('.pair-sand', { ...sandLevel(0.55), duration: 1 }, at('too-early'));
    show(tl, '.pair-day', at('too-early', undefined, 0.2), 0.8);
    swap(tl, '.v-lined', '.v-early', at('too-early'));
    swap(tl, '.bear-asleep', '.bear-awake', at('too-early'));

    tl.to('.pair-sand', { ...sandLevel(1), duration: 1.2 }, at('too-late'));
    hide(tl, '.pair-day', at('too-late'), 0.8);
    show(tl, '.spill', at('too-late', 'overflows'));
    swap(tl, '.v-early', '.v-late', at('too-late'));
    swap(tl, '.bear-awake', '.bear-droop', at('too-late'));
    swap(tl, '.bear-droop', '.bear-wild', at('too-late', 'Others'));

    // The skipped nap
    swap(tl, '.pair', '.study', at('missed-nap'));
    show(tl, '.study-after', at('missed-nap', 'they showed'));
  });

  return (
    <NightStage
      ref={ref}
      label="Three bear cubs. A jar of sand stands for sleep pressure and a sky for the body clock. When the jar is full and the sky is dark, the bear sleeps. Too early, the sky is still day. Too late, the jar overflows and the bear is wild. After a skipped nap, a bear is upset over a puzzle."
    >
      <g className="cast">
        <path d="M0 150 Q160 118 320 150 V180 H0 Z" fill={C.panel} />
        <Fade className="pip" from={0.3}>
          <Bear who="pip" mood="awake" x={56} y={120} s={0.85} />
          <T x={56} y={166}>
            Pip, baby
          </T>
        </Fade>
        <Fade className="juniper" from={0.3}>
          <Bear who="juniper" mood="happy" x={158} y={110} s={1.05} />
          <T x={158} y={166}>
            Juniper, 3
          </T>
        </Fade>
        <Fade className="moss" from={0.3}>
          <Bear who="moss" mood="wild" x={262} y={107} s={1.2} />
          <T x={260} y={166}>
            Moss, “nearly 5”
          </T>
        </Fade>
        <Fade className="say-pip">
          <Bubble x={56} y={74} w={50} text="Waah?" />
        </Fade>
        <Fade className="say-juniper">
          <Bubble x={152} y={48} w={104} text="One more story!" tail={6} />
        </Fade>
        <Fade className="say-moss">
          <Bubble x={258} y={38} w={92} text="I’m not tired." tail={4} />
        </Fade>
      </g>

      <Fade className="jars">
        <T x={160} y={24} size={15} fontWeight={700}>
          Sleep pressure
        </T>
        <Jar x={44} y={48} sandClass="sand-big" />
        <g className="notes">
          <Fade className="note-fill">
            <T x={150} y={78} anchor="start" fill={C.sand}>
              Awake: it fills
            </T>
          </Fade>
          <Fade className="note-empty">
            <T x={150} y={108} anchor="start" fill={C.moon}>
              Asleep: it empties
            </T>
          </Fade>
        </g>
        <Fade className="little">
          <T x={70} y={158}>
            Grown-up
          </T>
          <Jar x={138} y={48} sandClass="sand-small" />
          <T x={164} y={158}>
            Little one
          </T>
        </Fade>
        <Fade className="cup">
          <Bear who="juniper" mood="crying" x={252} y={118} s={1} />
          <Bubble x={250} y={68} w={84} text="Wrong cup!" tail={4} />
        </Fade>
      </Fade>

      <Fade className="clock">
        <clipPath id="ls-sky">
          <rect x={20} y={34} width={280} height={134} rx={10} />
        </clipPath>
        <T x={160} y={24} size={15} fontWeight={700}>
          Body clock
        </T>
        <g clipPath="url(#ls-sky)">
          <rect x={20} y={34} width={280} height={134} fill={C.deep} />
          <rect className="daylight" x={20} y={34} width={280} height={134} fill={C.day} />
          <circle className="sun" cx={90} cy={66} r={17} fill={C.sand} />
          <Fade className="rising-moon">
            <Moon x={232} y={100} r={15} />
          </Fade>
          <path d="M20 116 Q100 104 170 114 T300 110 V168 H20 Z" fill={C.panel} />
          <DrawnLine
            className="melatonin"
            d="M32 158 C130 158 160 156 196 142 S250 126 290 126"
            stroke={C.moon}
            width={3}
          />
          <Fade className="melatonin-label">
            <T x={34} y={146} anchor="start" fill={C.moon}>
              melatonin
            </T>
          </Fade>
        </g>
      </Fade>

      <Fade className="pair">
        <Jar x={40} y={24} sandClass="pair-sand" level={0.92} />
        <Fade className="spill">
          <path d="M44 22 Q66 6 88 22 Z" fill={C.sand} />
          <path d="M88 24 Q99 26 98 60 V110 H94 V60 Q95 34 86 28 Z" fill={C.sand} />
          <path d="M82 112 Q96 98 112 112 Z" fill={C.sand} />
        </Fade>
        <T x={66} y={130}>
          Sleep pressure
        </T>
        <SkyDisc x={254} y={66} r={38} dayClass="pair-day" />
        <T x={254} y={130}>
          Body clock
        </T>
        <Fade className="bear-asleep">
          <Bear who="moss" mood="asleep" x={160} y={76} s={1.2} />
        </Fade>
        <Fade className="bear-awake">
          <Bear who="moss" mood="awake" x={160} y={76} s={1.2} />
        </Fade>
        <Fade className="bear-droop">
          <Bear who="moss" mood="worn" x={160} y={80} s={1.2} rotate={12} />
        </Fade>
        <Fade className="bear-wild">
          <Bear who="moss" mood="wild" x={160} y={76} s={1.2} rotate={-8} />
          <path
            d="M128 44 l-7 -7 M160 34 v-9 M193 46 l7 -7"
            stroke={C.coral}
            strokeWidth={3}
            strokeLinecap="round"
          />
        </Fade>
        <Fade className="v-lined">
          <T x={160} y={162} size={14} fontWeight={700} fill={C.mint}>
            Lined up: sleep comes easier
          </T>
        </Fade>
        <Fade className="v-early">
          <T x={160} y={162} size={14} fontWeight={700} fill={C.day}>
            Too early: the clock says day
          </T>
        </Fade>
        <Fade className="v-late">
          <T x={160} y={162} size={14} fontWeight={700} fill={C.coral}>
            Too late: the jar runs over
          </T>
        </Fade>
      </Fade>

      <Fade className="study">
        <Card2 x={20} title="After a nap" />
        <Bear who="juniper" mood="happy" x={62} y={88} />
        <Puzzle x={116} y={92} done />
        <Fade className="study-after">
          <Card2 x={168} title="Nap skipped" />
          <Bear who="juniper" mood="crying" x={208} y={88} />
          <Puzzle x={254} y={92} done={false} />
          <T x={234} y={138} fill={C.coral}>
            less joy
          </T>
          <T x={234} y={154} fill={C.coral}>
            more frustration
          </T>
        </Fade>
      </Fade>
    </NightStage>
  );
}

function Card2({ x, title }: { x: number; title: string }) {
  return (
    <>
      <rect x={x} y={16} width={132} height={148} rx={8} fill={C.panel} stroke={C.line} />
      <T x={x + 66} y={40} size={14} fontWeight={700}>
        {title}
      </T>
    </>
  );
}
