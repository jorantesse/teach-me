import { useSceneTimeline } from '@teach-me/player';
import {
  Bear,
  C,
  Card,
  Check,
  cues,
  draw,
  DrawnLine,
  Fade,
  furOf,
  hide,
  Jar,
  Moon,
  NightStage,
  show,
  swap,
  T,
  wavePath,
} from '../visuals';

function Heart({ x, y }: { x: number; y: number }) {
  return (
    <path
      transform={`translate(${x} ${y})`}
      d="M0 9 C-16 -2 -10 -13 0 -5 C10 -13 16 -2 0 9 Z"
      fill={C.coral}
    />
  );
}

const WINDOWS = [
  { id: 'moss', x: 104, y: 84 },
  { id: 'juniper', x: 146, y: 84 },
  { id: 'pip', x: 188, y: 84 },
  { id: 'you', x: 104, y: 126 },
] as const;

const DOCTOR = [
  { id: 'snore', text: 'Often snores, gasps or pauses', fill: C.cream },
  { id: 'terrors', text: 'Night terrors keep happening', fill: C.cream },
  { id: 'worried', text: 'You are worried. That’s enough.', fill: C.cream },
  { id: 'low', text: 'You feel low or anxious', fill: C.cream },
] as const;

export function AndYouAnimation() {
  const ref = useSceneTimeline<SVGSVGElement>((tl, segments, { reducedMotion }) => {
    const at = cues(segments);
    const slow = (seconds: number) => (reducedMotion ? 0.1 : seconds);

    swap(tl, '.kitchen', '.years', at('parent-sleep'));
    draw(tl, '.fathers', at('parent-sleep', 'Sleep dropped'), slow(6));
    draw(tl, '.mothers', at('parent-sleep', 'Sleep dropped'), slow(6));
    show(tl, '.gap', at('parent-sleep', 'neither'));

    swap(tl, '.years', '.battery', at('low-battery'));
    tl.to(
      '.charge',
      { attr: { width: 9 }, duration: slow(2.5) },
      at('low-battery', 'Broken sleep'),
    );

    swap(tl, '.battery', '.debate', at('training-debate'));
    show(tl, '.five-years', at('training-debate', 'One trial'));
    show(tl, '.six-months', at('training-debate', 'many advise'));
    show(tl, '.hearts', at('training-debate', 'Loving'));

    swap(tl, '.debate', '.kindness', at('small-kindness'));
    show(tl, '.k-trade', at('small-kindness', 'Trade'));
    show(tl, '.k-laundry', at('small-kindness', 'Go to bed'));
    show(tl, '.k-casserole', at('small-kindness', 'Say yes'));

    swap(tl, '.kindness', '.doctor', at('ask-doctor'));
    show(tl, '.d-snore', at('ask-doctor', 'often snores'));
    show(tl, '.d-terrors', at('ask-doctor', 'if night terrors'));
    show(tl, '.d-worried', at('ask-doctor', 'or simply'));
    show(tl, '.d-emergency', at('ask-doctor', 'Struggling'));
    show(tl, '.d-low', at('ask-doctor', 'And if you'));

    swap(tl, '.doctor', '.recap', at('makes-sense'));
    show(tl, '.r-line-up', at('makes-sense', undefined, 0.3));
    show(tl, '.r-waves', at('makes-sense', 'Nights made'));
    show(tl, '.r-small', at('makes-sense', 'Small people'));

    swap(tl, '.recap', '.house', at('good-night'));
    hide(tl, '.light-moss', at('good-night', 'not doing it wrong'));
    hide(tl, '.light-juniper', at('good-night', "You're doing"));
    hide(tl, '.light-pip', at('good-night', 'tired'));
    hide(tl, '.light-you', at('good-night', 'Good night'));
    // And one comes back on, as is tradition.
    show(tl, '.light-pip', at('good-night', 'bears'), 0.15);
  });

  return (
    <NightStage
      ref={ref}
      label="A tired grown-up bear at night. Parents' sleep drops after a birth and stays a little below its old level six years later. A level scale: loving parents with and without sleep training. Small kindnesses, and reasons to ask a doctor. A house whose windows go dark one by one, until the baby's comes back on."
    >
      <g className="kitchen">
        <rect x={214} y={22} width={70} height={60} rx={4} fill={C.deep} stroke={C.line} />
        <Moon x={252} y={50} r={15} />
        <path d="M249 22 V82 M214 52 H284" stroke={C.line} />
        <rect x={34} y={30} width={62} height={26} rx={6} fill={C.deep} stroke={C.line} />
        <T x={65} y={48} size={15} fill={C.mint} fontWeight={700}>
          3:07
        </T>
        <ellipse cx={156} cy={142} rx={32} ry={30} fill={furOf('grownup')} />
        <Bear who="grownup" mood="worn" x={156} y={86} s={1.7} />
        <path d="M0 142 H320 V180 H0 Z" fill="#6d5148" />
        <g transform="translate(212 126)">
          <rect x={-11} y={-10} width={22} height={26} rx={4} fill={C.cream} />
          <path d="M11 -4 q10 1 9 8 q-1 7 -9 6" fill="none" stroke={C.cream} strokeWidth={3} />
          <path
            d="M-4 -15 q-4 -5 0 -9 M5 -15 q-4 -5 0 -9"
            fill="none"
            stroke={C.soft}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </g>
      </g>

      <Fade className="years">
        <T x={160} y={24} size={14} fontWeight={700}>
          Parents’ sleep, on average
        </T>
        <path d="M34 58 H296" stroke={C.soft} strokeDasharray="4 4" />
        <T x={296} y={50} anchor="end" fill={C.soft}>
          before the baby
        </T>
        <DrawnLine
          className="fathers"
          d="M34 58 H66 L78 82 C110 78 170 72 296 70"
          stroke={C.moon}
          width={3}
        />
        <DrawnLine
          className="mothers"
          d="M34 58 H66 L78 134 C100 112 150 82 296 74"
          stroke={C.sand}
          width={3}
        />
        <T x={92} y={138} anchor="start" fill={C.sand}>
          mothers
        </T>
        <T x={88} y={94} anchor="start" fill={C.moon}>
          fathers
        </T>
        <Fade className="gap">
          <T x={296} y={98} anchor="end" fill={C.cream} fontWeight={700}>
            not quite back
          </T>
        </Fade>
        <path d="M34 148 H296" stroke={C.line} />
        <T x={70} y={166}>
          birth
        </T>
        <T x={183} y={166} fill={C.soft} fontStyle="italic">
          a sketch, not to scale
        </T>
        <T x={296} y={166} anchor="end">
          6 years
        </T>
      </Fade>

      <Fade className="battery">
        <Bear who="grownup" mood="worn" x={92} y={90} s={1.9} />
        <rect
          x={170}
          y={66}
          width={108}
          height={48}
          rx={8}
          fill={C.deep}
          stroke={C.cream}
          strokeWidth={3}
        />
        <rect x={280} y={80} width={8} height={20} rx={3} fill={C.cream} />
        <rect className="charge" x={176} y={72} width={96} height={36} rx={4} fill={C.coral} />
        <T x={224} y={138}>
          Not bad planning.
        </T>
        <T x={224} y={154}>
          Just broken sleep.
        </T>
      </Fade>

      <Fade className="debate">
        <path
          d="M160 34 V104 M138 106 H182"
          stroke={C.soft}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <path d="M76 40 H244" stroke={C.soft} strokeWidth={4} strokeLinecap="round" />
        {[76, 244].map((x) => (
          <g key={x}>
            <path
              d={`M${x} 40 L${x - 34} 84 H${x + 34} Z`}
              fill="none"
              stroke={C.line}
              strokeWidth={2}
            />
            <path
              d={`M${x - 40} 84 H${x + 40} Q${x + 30} 98 ${x} 98 Q${x - 30} 98 ${x - 40} 84 Z`}
              fill={C.panel}
              stroke={C.soft}
            />
          </g>
        ))}
        <T x={76} y={116} fontWeight={700}>
          Sleep training
        </T>
        <T x={244} y={116} fontWeight={700}>
          Another way
        </T>
        <Fade className="hearts">
          <Heart x={76} y={72} />
          <Heart x={244} y={72} />
        </Fade>
        <Fade className="five-years">
          <T x={160} y={144} fill={C.mint}>
            5 years on: no lasting harm or benefit found
          </T>
        </Fade>
        <Fade className="six-months">
          <T x={160} y={164} fill={C.soft}>
            Under 6 months: many advise against it
          </T>
        </Fade>
      </Fade>

      <Fade className="kindness">
        <T x={160} y={28} size={14} fontWeight={700}>
          Small things count
        </T>
        <Fade className="k-trade">
          <Card x={10} y={44} w={96} h={112} />
          <circle cx={58} cy={82} r={20} fill={C.deep} stroke={C.soft} />
          <path d="M58 62 A20 20 0 0 1 58 102 Z" fill={C.sand} />
          <T x={58} y={126}>
            Trade half
          </T>
          <T x={58} y={142}>
            a night
          </T>
        </Fade>
        <Fade className="k-laundry">
          <Card x={112} y={44} w={96} h={112} />
          <path d="M138 80 Q142 58 156 68 Q166 54 176 68 Q184 66 183 80 Z" fill={C.coral} />
          <path d="M134 80 H186 L180 104 H140 Z" fill={C.soft} />
          <path d="M148 86 V98 M160 86 V98 M172 86 V98" stroke={C.line} strokeWidth={3} />
          <T x={160} y={126}>
            The laundry
          </T>
          <T x={160} y={142}>
            can wait
          </T>
        </Fade>
        <Fade className="k-casserole">
          <Card x={214} y={44} w={96} h={112} />
          <path d="M238 82 H286 V94 Q286 102 278 102 H246 Q238 102 238 94 Z" fill={C.mint} />
          <path
            d="M230 86 H238 M286 86 H294"
            stroke={C.mint}
            strokeWidth={5}
            strokeLinecap="round"
          />
          <path d="M240 78 Q262 62 284 78 Z" fill={C.cream} />
          <circle cx={262} cy={66} r={3.5} fill={C.cream} />
          <T x={262} y={126}>
            Say yes to
          </T>
          <T x={262} y={142}>
            the casserole
          </T>
        </Fade>
      </Fade>

      <Fade className="doctor">
        <Card x={24} y={10} w={272} h={160} />
        <T x={160} y={32} size={14} fontWeight={700}>
          Good reasons to ask a doctor
        </T>
        {DOCTOR.map((d, i) => (
          <Fade key={d.id} className={`d-${d.id}`}>
            <Check x={42} y={52 + i * 20} />
            <T x={62} y={56 + i * 20} anchor="start" fill={d.fill}>
              {d.text}
            </T>
          </Fade>
        ))}
        <Fade className="d-emergency">
          <rect x={36} y={132} width={248} height={28} rx={8} fill={C.coral} />
          <T x={160} y={150.5} fill={C.deep} fontWeight={700}>
            Struggling to breathe: emergency call
          </T>
        </Fade>
      </Fade>

      <Fade className="recap">
        <Fade className="r-line-up">
          <g transform="translate(20 52) scale(0.8)">
            <Jar x={0} y={0} sandClass="recap-sand" level={0.92} />
          </g>
          <circle cx={88} cy={88} r={19} fill={C.deep} stroke={C.soft} strokeWidth={1.5} />
          <Moon x={90} y={88} r={10} />
          <T x={62} y={146}>
            lining up
          </T>
        </Fade>
        <Fade className="r-waves">
          <path
            d={wavePath({ x: 122, y: 74, width: 80, depth: 34, cycles: 4 })}
            fill="none"
            stroke={C.moon}
            strokeWidth={3}
          />
          <T x={162} y={146}>
            waves
          </T>
        </Fade>
        <Fade className="r-small">
          <Bear who="pip" mood="happy" x={228} y={100} s={0.6} />
          <Bear who="juniper" mood="happy" x={256} y={90} s={0.75} />
          <Bear who="moss" mood="happy" x={290} y={80} s={0.9} />
          <T x={258} y={146}>
            their own speed
          </T>
        </Fade>
      </Fade>

      <Fade className="house">
        <Moon x={268} y={40} r={18} />
        <path d="M0 158 Q160 146 320 158 V180 H0 Z" fill={C.panel} />
        <rect x={92} y={70} width={136} height={92} fill="#6d5f8f" />
        <path d="M80 74 L160 24 L240 74 Z" fill="#4c4370" />
        <rect x={150} y={124} width={26} height={38} rx={3} fill={C.deep} />
        <circle cx={171} cy={144} r={1.6} fill={C.sand} />
        {WINDOWS.map((w) => (
          <g key={w.id}>
            <rect x={w.x} y={w.y} width={28} height={28} rx={3} fill={C.deep} />
            <rect
              className={`light-${w.id}`}
              x={w.x}
              y={w.y}
              width={28}
              height={28}
              rx={3}
              fill={C.sand}
            />
            <path
              d={`M${w.x + 14} ${w.y} v28 M${w.x} ${w.y + 14} h28`}
              stroke="#4c4370"
              strokeWidth={2}
            />
          </g>
        ))}
      </Fade>
    </NightStage>
  );
}
