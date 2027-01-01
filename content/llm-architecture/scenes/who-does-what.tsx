// Scene 8 — who-does-what (interactive): five roles on the map of a model's life, each with a card
// that starts with the daily work; plus what job ads ask for, and what evals are. The map is the
// role picker. The intro operates the controls until the learner touches one.
import { memo } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { Segmented, Swap, lit, useGuidedState } from '../interactive';
import type { DemoStep } from '../interactive';
import { BADGE_W, DataBadge } from '../visuals';
import type { Cues } from '../visuals';
import {
  ADS,
  AD_TITLES,
  FROM_SOFTWARE,
  ROLES,
  ROLE_IDS,
  SOURCES,
  STAGES,
  SURVEY,
} from './who-does-what-data';
import type { Region, Role, RoleId, Shares, StageId } from './who-does-what-data';
import './who-does-what.css';

type View = 'roles' | 'ads' | 'evals';

interface Settings {
  view: View;
  role: RoleId;
}

const INITIAL: Settings = { view: 'roles', role: 'scientist' };

/** Things the narration can point at, per view. */
type RolesTarget = StageId | Region | 'days' | 'math' | 'carries' | 'picker';
type AdsTarget = 'ads' | 'llms' | 'training';
type EvalsTarget = 'runs' | 'survey' | 'manual';
type Target = RolesTarget | AdsTarget | EvalsTarget;

const VIEW_OF: Partial<Record<Target, View>> = {
  ads: 'ads',
  llms: 'ads',
  training: 'ads',
  runs: 'evals',
  survey: 'evals',
  manual: 'evals',
};

function demo({ at }: Cues) {
  const steps: DemoStep<Settings, Target>[] = [
    { at: at('model-life', 'data,'), lit: 'data' },
    { at: at('model-life', 'pretraining'), lit: 'pretraining' },
    { at: at('model-life', 'post-training'), lit: 'post-training' },
    { at: at('model-life', 'serving'), lit: 'serving' },
    { at: at('model-life', 'product'), lit: 'product' },

    { at: at('research'), lit: 'research' },
    { at: at('research', 'form a'), lit: 'days' },

    { at: at('systems'), set: { role: 'systems' }, lit: 'systems' },
    { at: at('systems', 'Keep'), lit: 'days' },
    { at: at('systems', 'Caches'), lit: 'math' },

    { at: at('applied'), set: { role: 'ai' }, lit: 'applied' },
    { at: at('applied', 'You build'), lit: 'days' },

    { at: at('job-ads'), set: { view: 'ads' }, lit: 'ads' },
    { at: at('job-ads', 'seventy-three'), lit: 'llms' },
    { at: at('job-ads', 'Nine percent'), lit: 'training' },

    { at: at('evals'), set: { view: 'evals' }, lit: 'runs' },
    { at: at('manual-review'), lit: 'survey' },
    { at: at('manual-review', 'sixty-one'), lit: 'manual' },

    { at: at('pick-role'), set: { view: 'roles' }, lit: 'picker' },
    { at: at('pick-role', 'the work'), lit: 'days' },
    { at: at('pick-role', 'the math'), lit: 'math' },
    { at: at('pick-role', "what you'd"), lit: 'carries' },
  ];
  return steps;
}

const size = (share: number) => ({ '--share': `${share}%` }) as CSSProperties;

// ---------------------------------------------------------------------------
// Map: the pipeline, and one radio per role with its stages marked below the pipeline's
// ---------------------------------------------------------------------------

const REGION_STAGES: Readonly<Record<Region, readonly StageId[]>> = {
  research: ['data', 'pretraining', 'post-training'],
  systems: ['pretraining', 'serving'],
  applied: ['product'],
};

const isRegion = (t: Target | null): t is Region => t !== null && t in REGION_STAGES;

function MapRow({ role, isLit }: { role: Role; isLit: boolean }) {
  return (
    <span className="wd-row" {...lit(isLit)}>
      <span className="wd-name">{role.name}</span>
      <span className="tm-visually-hidden">
        , {role.stages.join(', ')}
        {role.place && `, ${role.place}`}
      </span>
      <span className="wd-stages wd-track" aria-hidden="true">
        {STAGES.map((s) => (
          <i key={s.id} data-on={role.stages.includes(s.id) || undefined} />
        ))}
        {role.place && <small>{role.place}</small>}
      </span>
    </span>
  );
}

interface MapProps {
  role: RoleId;
  onChange: (role: RoleId) => void;
  target: Target | null;
}

function RoleMap({ role, onChange, target }: MapProps) {
  const region = isRegion(target) ? target : null;
  const litStages: readonly (Target | null)[] = region ? REGION_STAGES[region] : [target];
  return (
    <div className="wd-map">
      <p className="la-label" id="wd-life">
        A model’s life, and who works where
      </p>
      <ol className="wd-stages wd-pipeline" aria-labelledby="wd-life">
        {STAGES.map((s) => (
          <li key={s.id} {...lit(litStages.includes(s.id))}>
            {s.label}
          </li>
        ))}
      </ol>
      <Segmented
        legend="Role"
        hideLegend
        layout="grid"
        options={ROLE_IDS.map((id) => ({
          value: id,
          label: <MapRow role={ROLES[id]} isLit={region === ROLES[id].region} />,
        }))}
        value={role}
        onChange={onChange}
        lit={target === 'picker'}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Card: every section swaps on its own, so the same thing is in the same place for every role
// ---------------------------------------------------------------------------

function PerRole({ show, render }: { show: RoleId; render: (role: Role) => ReactNode }) {
  const children = Object.fromEntries(ROLE_IDS.map((id) => [id, render(ROLES[id])]));
  return <Swap show={show}>{children as Record<RoleId, ReactNode>}</Swap>;
}

const list = (items: readonly string[]) => (
  <ul>
    {items.map((item) => (
      <li key={item}>{item}</li>
    ))}
  </ul>
);

const Card = memo(function Card({ role, target }: { role: RoleId; target: Target | null }) {
  return (
    <section className="wd-card" aria-label={ROLES[role].title}>
      <PerRole
        show={role}
        render={(r) => (
          <>
            <h3>{r.title}</h3>
            <p className="wd-gist">{r.gist}</p>
          </>
        )}
      />
      <div className="wd-days" {...lit(target === 'days')}>
        <h4>What the days contain</h4>
        <PerRole
          show={role}
          render={(r) => (
            <ul>
              {r.days.map(([lead, rest]) => (
                <li key={lead}>
                  <strong>{lead}</strong> {rest}
                </li>
              ))}
            </ul>
          )}
        />
      </div>
      <div className="wd-math" {...lit(target === 'math')}>
        <PerRole
          show={role}
          render={(r) => (
            <>
              <h4>
                Math you’d touch{r.mathDepth && <span className="la-note">, {r.mathDepth}</span>}
              </h4>
              <ul>
                {r.math.map(({ idea, scene }) => (
                  <li key={idea}>
                    {idea} <small>scene {scene}</small>
                  </li>
                ))}
              </ul>
            </>
          )}
        />
      </div>
      <div className="wd-switching">
        <div {...lit(target === 'carries')}>
          <h4>Carries over from software</h4>
          <PerRole show={role} render={(r) => list(r.carries)} />
        </div>
        <div>
          <h4>What you’d need to learn</h4>
          <PerRole show={role} render={(r) => list(r.learn)} />
        </div>
      </div>
      <div className="wd-distance">
        <h4>Distance from software engineering</h4>
        <p>
          <span aria-hidden="true">close</span>
          <span className="wd-scale" aria-hidden="true">
            {[1, 2, 3, 4].map((step) => (
              <i key={step} data-on={step <= ROLES[role].distance || undefined} />
            ))}
          </span>
          <span aria-hidden="true">far</span>
          <strong>{ROLES[role].distance} of 4</strong>
        </p>
      </div>
    </section>
  );
});

// ---------------------------------------------------------------------------
// Numbers
// ---------------------------------------------------------------------------

function Source({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

function ShareCells({ shares, isLit = false }: { shares: Shares; isLit?: boolean }) {
  return shares.map((share, i) => (
    <td key={i}>
      {/* The narration quotes the AI engineer column. */}
      <span className="wd-share" style={size(share)} {...lit(isLit && i === 0)}>
        {Math.round(share)}%
      </span>
    </td>
  ));
}

const Ads = memo(function Ads({ target }: { target: Target | null }) {
  return (
    <section className="wd-ads" aria-label="What job ads ask for">
      <table {...lit(target === 'ads')}>
        <caption className="la-label">2026 job ads that mention…</caption>
        <thead>
          <tr>
            <td />
            {AD_TITLES.map((title) => (
              <th key={title} scope="col">
                {title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ADS.map(({ id, label, shares }) => (
            <tr key={id}>
              <th scope="row">{label}</th>
              <ShareCells shares={shares} isLit={target === id} />
            </tr>
          ))}
        </tbody>
        <tbody className="wd-people">
          <tr>
            <th scope="rowgroup" colSpan={4}>
              And of the people with these titles…
            </th>
          </tr>
          <tr>
            <th scope="row">Previous job in software engineering</th>
            <ShareCells shares={FROM_SOFTWARE} />
          </tr>
        </tbody>
      </table>
      <div className="la-note">
        <p>
          “ML engineer” is the title in between: training, fine-tuning and serving a company’s own
          models.
        </p>
        <p>
          One analysis, by a recruiting company:{' '}
          <Source href={SOURCES.ads}>Kello, January–October 2026</Source>. Based on 35,045 AI
          engineer, 22,452 ML engineer and 2,747 research engineer ads.
        </p>
      </div>
    </section>
  );
});

const RUNS = 20;
const WRONG_RUN = 13;

function Runs({ wrong }: { wrong?: number }) {
  return (
    <span className="wd-runs" aria-hidden="true">
      {Array.from({ length: RUNS }, (_, i) => (
        <i key={i} data-wrong={i === wrong || undefined}>
          {i === wrong ? '✕' : '✓'}
        </i>
      ))}
    </span>
  );
}

const Evals = memo(function Evals({ target }: { target: Target | null }) {
  return (
    <section className="wd-evals" aria-label="Evals">
      <div className="wd-tests" {...lit(target === 'runs')}>
        <p className="wd-tests-head">
          <span className="la-label">Same test, {RUNS} runs</span>
          <svg viewBox={`-1 -1 ${BADGE_W + 2} 18`} role="img" aria-label="toy numbers">
            <DataBadge kind="toy" />
          </svg>
        </p>
        <div>
          <h4>Unit test</h4>
          <p>
            <code>add(2, 2) === 4</code>
          </p>
          <Runs />
          <p>
            <strong>Passes.</strong> Run it once and you know.
          </p>
        </div>
        <div>
          <h4>Eval</h4>
          <p>“Can I still return this?” Is the bot’s answer right?</p>
          <Runs wrong={WRONG_RUN} />
          <p>
            <strong>
              {RUNS - 1} of {RUNS} right.
            </strong>{' '}
            Check more cases against a rubric for accuracy and usefulness.
          </p>
        </div>
      </div>
      <div className="wd-survey" {...lit(target === 'survey')}>
        <h4>How engineers building with AI evaluate (survey, mid-2026)</h4>
        <ul>
          {SURVEY.map(({ id, label, note, share }) => (
            <li key={id} {...lit(target === id)}>
              <span>
                <strong>{label}</strong> <span className="la-note">{note}</span>
              </span>
              <span className="wd-share" style={size(share)}>
                {share}%
              </span>
            </li>
          ))}
        </ul>
        <p className="la-note">
          One survey from mid-2026, about 1,050 engineers who chose to take part:{' '}
          <Source href={SOURCES.survey}>2026 AI Engineering Survey</Source> (Notion, Amplify,
          Vercel). Figures from a <Source href={SOURCES.surveyFigures}>write-up of the talk</Source>
          .
        </p>
      </div>
    </section>
  );
});

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

const VIEWS: readonly { value: View; label: string }[] = [
  { value: 'roles', label: 'Roles' },
  { value: 'ads', label: 'What job ads ask for' },
  { value: 'evals', label: 'Evals' },
];

export function WhoDoesWhatExplorer() {
  const { state, lit: cue, update } = useGuidedState<Settings, Target>(INITIAL, demo);
  const { view, role } = state;
  // What the narration points at may be in a view the learner has left.
  const elsewhere = cue !== null && (VIEW_OF[cue] ?? 'roles') !== view;
  const target = elsewhere ? null : cue;

  return (
    <div className="wd">
      <div className="wd-layout">
        <Segmented
          legend="View"
          hideLegend
          options={VIEWS}
          value={view}
          onChange={(next) => update({ view: next })}
          lit={elsewhere}
        />
        <div className="wd-views">
          <Swap show={view}>
            {{
              roles: (
                <div className="wd-roles">
                  <RoleMap
                    role={role}
                    onChange={(next) => update({ role: next })}
                    target={target}
                  />
                  <Card role={role} target={target} />
                  <p className="wd-footnote la-note">
                    Activities from published job postings, December 2026. Titles vary by company.
                    Distance is our judgment, and so is what carries over and what to learn.
                  </p>
                </div>
              ),
              ads: <Ads target={target} />,
              evals: <Evals target={target} />,
            }}
          </Swap>
        </div>
      </div>
    </div>
  );
}
