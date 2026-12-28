import Link from "next/link";
import { ArrowDown, ArrowRight, BadgeCheck, CircleDollarSign, HeartHandshake, Search, ShieldCheck, Sparkles } from "lucide-react";
import { Reveal } from "@/components/shared/reveal";
import { FeaturedListings } from "@/components/marketplace/featured-listings";
import { CategoryBrowser } from "@/components/marketplace/category-browser";
import { CustomerTestimonials } from "@/components/marketplace/customer-testimonials";

const steps = [
  {
    number: "01",
    title: "Find your next favourite",
    description: "Search the community marketplace for something useful, loved, and ready for its next chapter.",
  },
  {
    number: "02",
    title: "Know who you’re buying from",
    description: "Seller applications and product listings are reviewed to help make every exchange more trustworthy.",
  },
  {
    number: "03",
    title: "Pay with confidence",
    description: "A protected checkout keeps payment and order updates together from purchase to delivery.",
  },
  {
    number: "04",
    title: "Pass good things on",
    description: "When your order arrives, share an honest review and help the community shop with confidence.",
  },
];

const principles = [
  {
    icon: BadgeCheck,
    title: "Verified sellers",
    description: "Seller applications are reviewed before accounts can start listing.",
  },
  {
    icon: ShieldCheck,
    title: "Thoughtful moderation",
    description: "Every new listing goes through an approval step before it appears in the marketplace.",
  },
  {
    icon: CircleDollarSign,
    title: "Secure checkout",
    description: "Payments are verified by the server before an order is marked as paid.",
  },
  {
    icon: HeartHandshake,
    title: "A community that cares",
    description: "Order-based reviews help buyers make informed choices and sellers build trust.",
  },
];

export default function Home() {
  return (
    <main>
      <section className="hero-wrap">
        <div className="hero container-shell">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-dot" /> A more thoughtful way to shop local</p>
            <h1>Good things deserve <em>another story.</em></h1>
            <p className="hero-description">
              Discover pre-loved finds from people in your community. Buy with confidence, sell with purpose, and keep useful things in good hands.
            </p>
            <form action="/browse" className="hero-search" role="search">
              <Search aria-hidden="true" size={20} />
              <label className="sr-only" htmlFor="marketplace-search">Search the marketplace</label>
              <input id="marketplace-search" name="q" placeholder="What are you looking for?" />
              <button type="submit">Search</button>
            </form>
            <div className="hero-actions">
              <Link className="button button-primary" href="/browse">
                Explore listings <ArrowRight aria-hidden="true" size={17} />
              </Link>
              <Link className="button button-quiet" href="/register?intent=sell">
                Start selling <ArrowRight aria-hidden="true" size={17} />
              </Link>
            </div>
            <p className="hero-note">A local marketplace built around people, not just products.</p>
          </div>

          <div className="hero-art" aria-label="Illustration of good things finding a new home" role="img">
            <div className="art-sun" />
            <div className="art-ring art-ring-one" />
            <div className="art-ring art-ring-two" />
            <div className="art-card art-card-back">
              <span className="art-card-label">made to be</span>
              <span className="art-card-word">re-loved</span>
              <span className="art-card-line" />
            </div>
            <div className="art-card art-card-front">
              <div className="art-stamp"><HeartHandshake aria-hidden="true" size={22} /></div>
              <span className="art-card-label">the next chapter starts here</span>
              <span className="art-card-title">Find a little<br />something good.</span>
              <span className="art-card-arrow"><ArrowDown aria-hidden="true" size={18} /></span>
            </div>
            <span className="art-spark art-spark-one">✳</span>
            <span className="art-spark art-spark-two">✳</span>
            <span className="art-caption">Pass it on. Keep it close.</span>
          </div>
        </div>
        <div className="hero-bottom container-shell">
          <span>Thoughtful finds</span>
          <span className="hero-bottom-separator" />
          <span>Neighbourhood sellers</span>
          <span className="hero-bottom-separator" />
          <span>More life for good things</span>
        </div>
      </section>

      <section className="market-preview section-pad" id="marketplace-preview">
        <div className="container-shell preview-heading">
          <Reveal>
            <p className="eyebrow">The marketplace</p>
            <h2>Your next good find is <em>out there.</em></h2>
          </Reveal>
          <Link className="text-link" href="/browse">Browse the marketplace <ArrowRight aria-hidden="true" size={16} /></Link>
        </div>
        <div className="container-shell">
          <FeaturedListings />
        </div>
      </section>

      <section className="market-category-preview section-pad">
        <div className="container-shell preview-heading">
          <div>
            <p className="eyebrow">Browse with intention</p>
            <h2>Find your next thing <em>by category.</em></h2>
          </div>
          <Link className="text-link" href="/categories">All categories <ArrowRight aria-hidden="true" size={16} /></Link>
        </div>
        <div className="container-shell">
          <CategoryBrowser />
        </div>
      </section>

      <section className="how-section section-pad" id="how-it-works">
        <div className="container-shell">
          <div className="section-heading">
            <p className="eyebrow">A simple way to pass it on</p>
            <h2>Good exchanges start with <em>trust.</em></h2>
            <p>From the first search to the final review, each step is designed to feel clear and considered.</p>
          </div>
          <Reveal className="steps-grid">
            {steps.map((step) => (
              <article className="step-card" key={step.number}>
                <span className="step-number">{step.number}</span>
                <span className="step-rule" />
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="principles-section section-pad" id="why-bechedaw">
        <div className="container-shell principles-layout">
          <div className="principles-intro">
            <p className="eyebrow">Made for the community</p>
            <h2>Better finds.<br /><em>Better feeling.</em></h2>
            <p>Buying second-hand should be easier to trust. Bechedaw brings careful checks and clear order updates into one community marketplace.</p>
            <Link className="text-link" href="/about">Get to know Bechedaw <ArrowRight aria-hidden="true" size={16} /></Link>
          </div>
          <Reveal className="principles-grid">
            {principles.map(({ icon: Icon, title, description }) => (
              <article className="principle-card" key={title}>
                <span className="principle-icon"><Icon aria-hidden="true" size={20} /></span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
            <article className="principle-card principle-ai">
              <span className="principle-icon"><Sparkles aria-hidden="true" size={20} /></span>
              <h3>A little help finding it</h3>
              <p>Bechedaw Assistant will help shoppers discover suitable listings using actual marketplace data.</p>
            </article>
          </Reveal>
        </div>
      </section>

      <section className="sell-cta">
        <div className="container-shell sell-cta-inner">
          <div>
            <p className="eyebrow eyebrow-light">Make room for something new</p>
            <h2>Someone else might love<br />what you no longer need.</h2>
          </div>
          <Link className="button button-light" href="/register?intent=sell">
            Find your next owner <ArrowRight aria-hidden="true" size={17} />
          </Link>
        </div>
      </section>
      <CustomerTestimonials />
    </main>
  );
}
