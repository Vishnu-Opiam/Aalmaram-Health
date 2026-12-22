import { BanyanMark } from "@/components/site/banyan-mark";
import { MAIN } from "@/content/site/main";
import { Art } from "./art";
import { CallForm } from "./call-form";

type Css = React.CSSProperties & Record<`--${string}`, string>;
const css = (style: Css) => style;

/** Copy with [[what we still need]] shown as a labelled placeholder. */
export function Copy({ text }: { text: string }) {
  return text.split(/(\[\[.*?\]\])/).map((part, i) =>
    part.startsWith("[[") ? (
      <mark key={i} className="hp-todo">
        To come: {part.slice(2, -2)}
      </mark>
    ) : (
      part
    ),
  );
}

const Cta = ({ className = "" }: { className?: string }) => (
  <a href="#call" data-cta="primary" className={`hp-btn ${className}`}>
    {MAIN.cta}
  </a>
);

export function Header() {
  return (
    <header className="hp-head">
      <div className="hp-wrap hp-head-row">
        <a href="#top" className="hp-brand" aria-label="Aal Care, back to the top">
          <BanyanMark />
          Aal Care
        </a>
        <nav className="hp-nav" aria-label="On this page">
          <ul>
            {MAIN.nav.map((item) => (
              <li key={item.href}>
                <a href={item.href}>{item.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <a href="#call" className="hp-btn">
          <span className="hp-only-wide">{MAIN.cta}</span>
          <span className="hp-only-narrow">Free call</span>
        </a>
      </div>
    </header>
  );
}

function Tag({ lines, className }: { lines: readonly string[]; className: string }) {
  return (
    <p className={`hp-tag ${className}`}>
      <span>{lines[0]}</span> {lines[1]}
    </p>
  );
}

export function Hero({ cue }: { cue: React.ReactNode }) {
  const { hero } = MAIN;
  return (
    <section className="hp-hero" id="top" aria-labelledby="hero-title">
      <div className="hp-scene" aria-hidden="true">
        <div className="hp-drift hp-cloud-a" style={css({ "--drift": "7vw", "--drift-time": "80s" })}><Art id="cloud-1" sizes="50vw" /></div>
        <div className="hp-drift hp-cloud-b" style={css({ "--drift": "-6vw", "--drift-time": "95s" })}><Art id="cloud-2" sizes="34vw" /></div>
        <div className="hp-drift hp-cloud-c" style={css({ "--drift": "9vw", "--drift-time": "110s" })}><Art id="cloud-3" sizes="40vw" /></div>
        <div className="hp-water"><Art id="water-1" sizes="100vw" /></div>
        <div className="hp-shore hp-sink" style={css({ "--by": "3vh" })}><Art id="far-shore" sizes="110vw" /></div>
        <div className="hp-far-isle hp-far-isle-a hp-sink" style={css({ "--by": "1vh" })}><Art id="isle-heritage" sizes="16vw" /></div>
        <div className="hp-far-isle hp-far-isle-b hp-sink" style={css({ "--by": "0vh" })}><Art id="isle-nature" sizes="14vw" /></div>
      </div>
      <div className="hp-wrap hp-hero-grid">
        <div className="hp-hero-text">
          <h1 id="hero-title">
            {hero.title[0]} <br className="hp-only-wide" />
            {hero.title[1]}
          </h1>
          <p className="hp-lead">{hero.lead}</p>
          <div className="hp-actions">
            <Cta />
            <a href="/experience" className="hp-link">{hero.experience}</a>
          </div>
          <p className="hp-reassure">{hero.reassure}</p>
          {cue}
        </div>
        <div className="hp-isle">
          <div className="hp-isle-float hp-sink" style={css({ "--by": "-5vh" })}>
            <Art id="hero-island" sizes="(min-width: 64rem) 62vw, 120vw" priority alt="A model of a banyan tree on a small island in the Kerala backwaters, with a stone seat around its trunk and a canoe at the jetty" />
          </div>
          <div className="hp-reflection" aria-hidden="true"><Art id="hero-island" sizes="(min-width: 64rem) 62vw, 120vw" /></div>
          <Tag lines={hero.tags.health} className="hp-tag-health" />
        </div>
      </div>
      <Tag lines={hero.tags.story} className="hp-tag-story" />
      <div className="hp-near hp-near-l hp-sink" style={css({ "--by": "-18vh" })} aria-hidden="true"><Art id="near-left" sizes="30vw" /></div>
      <div className="hp-near hp-near-r hp-sink" style={css({ "--by": "-22vh" })} aria-hidden="true"><Art id="near-right" sizes="30vw" /></div>
    </section>
  );
}

const PICTURES: Record<string, string> = { car: "obj-car", breakfast: "obj-breakfast", boat: "obj-boat", suitcase: "obj-suitcase" };

/** Phones have no room for the header's links, so the three people ask for most sit under the hero. */
export function Jump() {
  return (
    <nav className="hp-jump" aria-label="Jump to">
      <ul className="hp-wrap">
        {MAIN.nav.filter((item) => ["#health-check", "#price", "#questions"].includes(item.href)).map((item) => (
          <li key={item.href}><a href={item.href}>{item.label}</a></li>
        ))}
      </ul>
    </nav>
  );
}

/** The whole offer in one sentence, with the things it mentions set into the line. */
export function OneLine() {
  return (
    <section className="hp-section hp-one" aria-label="The offer in one sentence">
      <div className="hp-wrap">
        <p className="hp-line hp-serif">
          {MAIN.line.split(/(\{\w+\})/).map((part, i) => {
            const id = PICTURES[part.slice(1, -1)];
            return id ? <Art key={i} id={id} sizes="140px" /> : part;
          })}
        </p>
      </div>
    </section>
  );
}

export type ProofItem = { title: string; text: string; link?: { href: string; label: string } };

export function Proof({ title, items, testimonials }: { title: string; items: readonly ProofItem[]; testimonials: readonly { id: string; quote: string; attribution: string }[] }) {
  const { noReviews, reviews } = MAIN.proof;
  return (
    <section className="hp-wrap hp-proof" aria-labelledby="proof-title">
      <h2 id="proof-title" className="hp-proof-title">{title}</h2>
      <ul>
        {items.map((item) => (
          <li key={item.title}>
            <h3>{item.title}</h3>
            <p><Copy text={item.text} /></p>
            {item.link && <a href={item.link.href} className="hp-link">{item.link.label}</a>}
          </li>
        ))}
        <li>
          <h3>{testimonials.length ? reviews : noReviews.title}</h3>
          {testimonials.length ? (
            <div>
              {testimonials.map((t) => (
                <figure key={t.id}>
                  <blockquote>{t.quote}</blockquote>
                  <figcaption>{t.attribution}</figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <p>{noReviews.text}</p>
          )}
        </li>
      </ul>
    </section>
  );
}

const DAY_ART: Record<string, string> = { "1": "obj-car", "2": "obj-breakfast", "4–6": "obj-boat", "7": "obj-suitcase" };

export function Week() {
  const { week } = MAIN;
  return (
    <section className="hp-section hp-week" id="week" aria-labelledby="week-title">
      <div className="hp-wrap">
        <h2 id="week-title">{week.title}</h2>
        <div className="hp-days-frame">
          <div className="hp-bands" aria-hidden="true">
            <span>{week.bands.health}</span>
            <span>{week.bands.story}</span>
            <span>{week.bands.home}</span>
          </div>
          <ol className="hp-days">
            {week.days.map((day) => (
              <li key={day.n} data-day={day.n}>
                <p className="hp-day-n hp-serif">
                  <span className="sr-only">{day.n.length > 1 ? "Days" : "Day"} </span>
                  {day.n}
                </p>
                {DAY_ART[day.n] && (
                  <span className="hp-day-art hp-rise" aria-hidden="true"><Art id={DAY_ART[day.n]} sizes="(min-width: 64rem) 14vw, 40vw" /></span>
                )}
                <h3>{day.name}</h3>
                {"text" in day && <p><Copy text={day.text} /></p>}
                {"times" in day && (
                  <dl>
                    {day.times.map((t) => (
                      <div key={t.at}>
                        <dt>{t.at}</dt>
                        <dd><Copy text={t.text} /></dd>
                      </div>
                    ))}
                  </dl>
                )}
              </li>
            ))}
          </ol>
        </div>
        <div className="hp-week-foot">
          <p>{week.note}</p>
          <Cta />
        </div>
      </div>
    </section>
  );
}

function Tests({ title, items, className = "" }: { title: string; items: readonly (readonly string[])[]; className?: string }) {
  return (
    <div className={`hp-tests ${className}`}>
      <h3>{title}</h3>
      <dl>
        {items.map(([name, why]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{why}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function Check({ sources }: { sources: React.ReactNode }) {
  const { check } = MAIN;
  return (
    <section className="hp-section hp-dark hp-check" id="health-check" aria-labelledby="check-title">
      <div className="hp-canopy" aria-hidden="true">
        <div className="hp-canopy-l"><Art id="near-left" sizes="30vw" /></div>
        <div className="hp-canopy-r"><Art id="near-right" sizes="30vw" /></div>
      </div>
      <div className="hp-wrap hp-check-grid">
        <div className="hp-check-head">
          <h2 id="check-title">{check.title}</h2>
          <p className="hp-lead">{check.lead}</p>
          <p className="hp-check-fast">{check.fasting}</p>
        </div>
        <Tests title={check.essential.title} items={check.essential.items} className="hp-tests-essential" />
        <Tests title={check.wider.title} items={check.wider.items} className="hp-tests-wider" />
        <Tests title={check.personal.title} items={check.personal.items} className="hp-tests-personal" />
        <div className="hp-limit">
          <h3 className="hp-serif">{check.limitTitle}</h3>
          {check.limit.map((p) => <p key={p}><Copy text={p} /></p>)}
          {sources}
        </div>
      </div>
    </section>
  );
}

const Portrait = ({ label }: { label: string }) => (
  <div className="hp-portrait">
    <BanyanMark />
    <span className="hp-todo">To come: {label}</span>
  </div>
);

export function People() {
  const { people } = MAIN;
  return (
    <section className="hp-section hp-people" id="people" aria-labelledby="people-title">
      <div className="hp-wrap">
        <h2 id="people-title">{people.title}</h2>
        <div className="hp-ledger">
          {[people.ours, people.theirs].map((side) => (
            <div key={side.name}>
              <h3 className="hp-serif">{side.name}</h3>
              <ul>
                {side.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="hp-people-line">{people.line}</p>

        <div className="hp-founders">
          <div className="hp-founders-head">
            <h3 className="hp-serif">{people.foundersTitle}</h3>
            <p>{people.link}</p>
          </div>
          {people.founders.map((f) => (
            <figure key={f.name}>
              <Portrait label={f.photo} />
              <figcaption>
                <strong className="hp-serif">{f.name}</strong>
                <span>{f.role}</span>
                <span><Copy text={f.bio} /></span>
              </figcaption>
            </figure>
          ))}
          <figure>
            <Portrait label={people.doctor.photo} />
            <figcaption>
              <strong className="hp-serif">Your doctor</strong>
              <span>{people.doctor.role}</span>
              <span><Copy text={people.doctor.bio} /></span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}

/** The four papers, drawn in HTML so the words on them are real text and never a fake result. */
export function TakeHome() {
  const { home } = MAIN;
  return (
    <section className="hp-section hp-home" id="take-home" aria-labelledby="home-title">
      <div className="hp-wrap hp-home-grid">
        <div>
          <h2 id="home-title">{home.title}</h2>
          <p className="hp-lead">{home.lead}</p>
          <ul className="hp-home-list">
            {home.items.map((item) => (
              <li key={item.name}>
                <h3>{item.name}</h3>
                <p>{item.text}</p>
              </li>
            ))}
          </ul>
          <p className="hp-small"><Copy text={home.gp} /></p>
        </div>
        <div className="hp-folder" aria-hidden="true">
          <div className="hp-folder-back" />
          <div className="hp-paper hp-paper-scan"><b>Your scans</b><i /><em>Sample layout</em></div>
          <div className="hp-paper hp-paper-report"><b>Your report</b><u /><u /><u /><u /><u /><em>Sample layout</em></div>
          <div className="hp-paper hp-paper-plan"><b>Your plan</b><span>Looks healthy</span><u /><span>Keep an eye on</span><u /><span>Talk to your GP</span><u /><span>Test again</span><u /><em>Sample layout</em></div>
          <div className="hp-paper hp-paper-letter"><b>For your GP</b><span>Dear Doctor,</span><u /><u /><u /><em>Sample layout</em></div>
          <div className="hp-folder-front"><BanyanMark /></div>
          <span className="hp-folder-leaf hp-drift" style={css({ "--drift": "0.6rem", "--drift-time": "9s" })}><Art id="leaf-1" sizes="140px" /></span>
        </div>
      </div>
    </section>
  );
}

export function Price({ amount, children }: { amount?: string; children?: React.ReactNode }) {
  const { price } = MAIN;
  const lists = [
    [price.includedTitle, price.included],
    [price.quotedTitle, price.quoted],
    [price.yoursTitle, price.yours],
  ] as const;
  return (
    <section className="hp-section hp-price" id="price" aria-labelledby="price-title">
      <div className="hp-wrap">
        <div className="hp-price-head">
          <div>
            <h2 id="price-title">{price.title}</h2>
            <p className="hp-lead">{price.lead}</p>
          </div>
          <div className="hp-price-amount">
            <p>{price.label}</p>
            <p className="hp-serif"><Copy text={amount ?? price.amount} /></p>
            <p className="hp-price-total"><Copy text={price.total} /></p>
            <Cta />
          </div>
        </div>
        <div className="hp-price-lists">
          {lists.map(([title, items]) => (
            <div key={title}>
              <h3>{title}</h3>
              <ul>
                {items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {children}
      </div>
    </section>
  );
}

export function Stories() {
  const { stories } = MAIN;
  return (
    <section className="hp-section hp-stories" id="stories" aria-labelledby="stories-title">
      <div className="hp-scene" aria-hidden="true">
        <div className="hp-drift hp-story-cloud-a" style={css({ "--drift": "8vw", "--drift-time": "85s" })}><Art id="cloud-2" sizes="36vw" /></div>
        <div className="hp-drift hp-story-cloud-b" style={css({ "--drift": "-7vw", "--drift-time": "100s" })}><Art id="cloud-1" sizes="44vw" /></div>
      </div>
      <div className="hp-wrap">
        <div className="hp-stories-head">
          <h2 id="stories-title">{stories.title}</h2>
          <p className="hp-lead">{stories.lead}</p>
        </div>
        <ul className="hp-archipelago">
          {stories.items.map((story, i) => (
            <li key={story.id} data-story={story.id}>
              <div className="hp-story-art hp-depth" style={css({ "--by": `${[26, 58, 34, 64, 30][i]}px` })} aria-hidden="true">
                <Art id={`isle-${story.id}`} sizes="(min-width: 64rem) 42vw, 88vw" />
              </div>
              <h3 className="hp-serif">{story.name}</h3>
              <p>{story.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Closer() {
  const { closer } = MAIN;
  return (
    <section className="hp-section hp-closer" id="if-something-is-found" aria-labelledby="closer-title">
      <div className="hp-wrap hp-closer-grid">
        <div>
          <h2 id="closer-title">{closer.title}</h2>
          <p className="hp-lead">{closer.lead}</p>
        </div>
        <ol>
          {closer.steps.map((step) => (
            <li key={step.name}>
              <h3>{step.name}</h3>
              <p><Copy text={step.text} /></p>
            </li>
          ))}
        </ol>
        <p className="hp-closer-after">{closer.after}</p>
      </div>
    </section>
  );
}

export function Fit() {
  const { fit } = MAIN;
  return (
    <section className="hp-section hp-fit" aria-labelledby="fit-title">
      <div className="hp-wrap hp-fit-grid">
        <h2 id="fit-title">{fit.title}</h2>
        <div>
          <h3>{fit.yesTitle}</h3>
          <ul className="hp-serif">
            {fit.yes.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3>{fit.noTitle}</h3>
          <ul>
            {fit.no.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

type Item = { q: string; a: string; link?: { href: string; label: string } };
const Answer = ({ item }: { item: Item }) => (
  <p>
    <Copy text={item.a} />
    {item.link && <a href={item.link.href} className="hp-link">{item.link.label}</a>}
  </p>
);

export function Travel() {
  const { travel } = MAIN;
  return (
    <section className="hp-section hp-travel" id="getting-here" aria-labelledby="travel-title">
      <div className="hp-scene" aria-hidden="true">
        <div className="hp-drift hp-travel-cloud-a" style={css({ "--drift": "-8vw", "--drift-time": "90s" })}><Art id="cloud-1" sizes="46vw" /></div>
        <div className="hp-drift hp-travel-cloud-b" style={css({ "--drift": "6vw", "--drift-time": "75s" })}><Art id="cloud-3" sizes="38vw" /></div>
        <div className="hp-travel-shore"><Art id="far-shore" sizes="110vw" /></div>
        <div className="hp-drift hp-travel-boat" style={css({ "--drift": "-14vw", "--drift-time": "120s" })}><Art id="obj-boat" sizes="18vw" /></div>
      </div>
      <div className="hp-wrap hp-travel-grid">
        <h2 id="travel-title">{travel.title}</h2>
        <dl>
          {travel.items.map((item) => (
            <div key={item.q}>
              <dt>{item.q}</dt>
              <dd><Answer item={item} /></dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function Questions() {
  const { faq } = MAIN;
  return (
    <section className="hp-section hp-faq" id="questions" aria-labelledby="faq-title">
      <div className="hp-wrap hp-faq-grid">
        <h2 id="faq-title">{faq.title}</h2>
        <div>
          {faq.items.map((item) => (
            <details key={item.q}>
              <summary><h3>{item.q}</h3></summary>
              <Answer item={item} />
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Phones only: sticks to the bottom from the end of the hero until the form arrives, then lets go. */
export const StickyCall = () => (
  <div className="hp-sticky">
    <a href="#call" className="hp-btn hp-btn-wide">{MAIN.cta}</a>
  </div>
);

export function Call({ contact }: { contact: React.ReactNode }) {
  const { call } = MAIN;
  return (
    <section className="hp-call" id="call" aria-labelledby="call-title">
      <div className="hp-call-plate" aria-hidden="true"><Art id="under-tree" sizes="100vw" /></div>
      <div className="hp-wrap hp-call-grid">
        <div className="hp-call-card">
          <h2 id="call-title">{call.title}</h2>
          <p>{call.lead}</p>
          <CallForm submit={MAIN.submit} />
          <div className="hp-next">
            <h3>{call.nextTitle}</h3>
            <ol>
              {call.next.map((step) => (
                <li key={step}><Copy text={step} /></li>
              ))}
            </ol>
          </div>
          {contact}
        </div>
      </div>
    </section>
  );
}
