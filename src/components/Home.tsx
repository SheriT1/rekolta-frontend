
import "./Home.css";

type HomeProps = {
  onExploreProducts: () => void;
};

type IconName = "basket" | "clipboard" | "truck" | "sprout" | "chef";

function HomeIcon({ name }: { name: IconName }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {name === "basket" && (
        <>
          <rect x="5" y="21" width="38" height="6" rx="3" />
          <path d="M9 27l4 13h22l4-13" />
          <path d="M24 21C13 21 10 8 18 8c5 0 6 7 6 13Z" />
          <path d="M24 21C24 10 34 3 38 9c4 6-6 12-14 12Z" />
        </>
      )}

      {name === "clipboard" && (
        <>
          <path d="M17 9H11a3 3 0 0 0-3 3v29a3 3 0 0 0 3 3h26a3 3 0 0 0 3-3V12a3 3 0 0 0-3-3h-6" />
          <path d="M20 8a4 4 0 0 1 8 0h4v6H16V8Z" />
          <path d="m14 22 3 3 5-6M26 23h8" />
          <path d="m14 34 3 3 5-6M26 35h8" />
        </>
      )}

      {name === "truck" && (
        <>
          <path d="M4 10h26v25H4Z" />
          <path d="M30 18h8l7 10v7H30" />
          <path d="M30 28h15" />
          <circle cx="13" cy="36" r="5" fill="var(--home-icon-bg)" />
          <circle cx="37" cy="36" r="5" fill="var(--home-icon-bg)" />
        </>
      )}

      {name === "sprout" && (
        <>
          <path d="M24 43V25" />
          <path d="M24 29C7 29 4 17 4 8c13 0 20 8 20 21Z" />
          <path d="M24 29C41 29 44 17 44 8c-13 0-20 8-20 21Z" />
          <path d="M12 16l12 13 12-13" />
        </>
      )}

      {name === "chef" && (
        <>
          <path d="M12 30a10 10 0 1 1 4-19 9 9 0 0 1 16 0 10 10 0 1 1 4 19v12H12Z" />
          <path d="M12 35h24" />
        </>
      )}
    </svg>
  );
}

const steps: {
  icon: IconName;
  title: string;
  description: string;
}[] = [
  {
    icon: "basket",
    title: "Discover",
    description: "Browse seasonal products from local producers.",
  },
  {
    icon: "clipboard",
    title: "Request",
    description: "Choose the products you need and submit a purchase request.",
  },
  {
    icon: "truck",
    title: "Arrange",
    description: "Agree on delivery or pickup directly with the producer.",
  },
];

const communities: {
  icon: IconName;
  title: string;
  description: string;
  features: string[];
}[] = [
  {
    icon: "sprout",
    title: "For producers",
    description:
      "Reach professional kitchens and manage your seasonal harvest in one place.",
    features: [
      "Publish product listings",
      "Manage purchase requests",
      "Arrange delivery or pickup",
    ],
  },
  {
    icon: "chef",
    title: "For restaurants",
    description:
      "Find fresh ingredients and choose suppliers that meet your kitchen's needs.",
    features: [
      "Discover and save products",
      "Get product recommendations",
      "Manage your orders",
    ],
  },
];

export default function Home({ onExploreProducts }: HomeProps) {
  return (
    <main className="rk-home">
      {/* Hero */}
      <section
        className="rk-home-hero"
        aria-labelledby="rk-hero-title"
      >
        <div className="rk-home-hero-inner">
          <div className="rk-home-hero-copy">
            <span className="rk-home-eyebrow">
              REKOLTA · LOCAL FOOD MARKETPLACE
            </span>

            <h1 id="rk-hero-title">
              From local <em>fields</em>
              <br />
              to professional
              <br />
              <em className="rk-home-dark-em">kitchens.</em>
            </h1>

            <p>
              A marketplace connecting local producers and restaurants.
              Discover fresh, seasonal produce, build lasting partnerships,
              and keep food closer to home.
            </p>

            <div className="rk-home-hero-actions">
              <button
                className="rk-home-primary-btn"
                type="button"
                onClick={onExploreProducts}
              >
                Explore products <span aria-hidden="true">↗</span>
              </button>

              <a
                className="rk-home-secondary-link"
                href="#rk-home-story"
              >
                How it works
              </a>
            </div>
          </div>

          <div className="rk-home-hero-visual">
            <svg
              className="rk-home-hero-art"
              viewBox="0 0 850 680"
              preserveAspectRatio="xMidYMid meet"
              role="img"
              aria-label="Fresh local vegetables with flowing green waves"
            >
              <defs>
                <clipPath id="rk-hero-image-mask">
                  <path
                    d="M 850 0
                       L 850 620
                       C 680 655 500 640 330 615
                       C 160 590 100 625 0 655
                       C 110 540 155 350 250 190
                       C 355 35 525 0 850 0
                       Z"
                  />
                </clipPath>
              </defs>

              <g clipPath="url(#rk-hero-image-mask)">
                <image
                  href="/images/fresh_produce.png"
                  x="0"
                  y="0"
                  width="850"
                  height="680"
                  preserveAspectRatio="xMidYMid slice"
                />

               {/* Light green wave */}
                  <path
                    d="M 0 625
                      C 180 560 320 565 455 590
                      C 610 620 725 595 850 530
                      L 850 680 L 0 680 Z"
                    fill="#B8D59F"
                  />

                  {/* Medium green wave */}
                  <path
                    d="M 0 640
                      C 180 585 320 585 455 610
                      C 610 640 725 615 850 558
                      L 850 680 L 0 680 Z"
                    fill="#679B54"
                  />
              </g>

              {/* Leaf outline */}
              <path
                d="M 0 655
                  C 110 540 155 350 250 190
                  C 355 35 525 0 850 0"
                fill="none"
                stroke="#679B54"
                strokeWidth="5"
              />
            </svg>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section
        className="rk-home-workflow"
        id="rk-home-story"
        aria-labelledby="rk-story-title"
      >
        <div className="rk-home-container">
          <h2 id="rk-story-title">
            From harvest to <em>kitchen.</em>
          </h2>

          <p className="rk-home-section-intro">
            A simple and direct way to source local ingredients.
          </p>

          <div className="rk-home-steps">
            {steps.map((step, index) => (
              <div className="rk-home-step-wrapper" key={step.title}>
                <article className="rk-home-step">
                  <div className="rk-home-step-icon">
                    <HomeIcon name={step.icon} />
                  </div>

                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </article>

                {index < steps.length - 1 && (
                  <span
                    className="rk-home-step-arrow"
                    aria-hidden="true"
                  >
                    →
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Producers and restaurants */}
      <section
        className="rk-home-communities"
        aria-labelledby="rk-communities-title"
      >
        <div className="rk-home-container">
          <h2 id="rk-communities-title">
            Bringing two communities together.
          </h2>

          <div className="rk-home-community-grid">
            {communities.map((community) => (
              <article
                className="rk-home-community-card"
                key={community.title}
              >
                <div className="rk-home-community-decoration">
                  <svg
                    viewBox="0 0 150 280"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M0 0 H150
                         C150 150 0 145 0 280 Z"
                      fill="#b8d59f"
                    />

                    <path
                      d="M0 0 H140
                         C140 140 0 140 0 260 Z"
                      fill="#18482f"
                    />
                  </svg>

                  <div className="rk-home-community-icon">
                    <HomeIcon name={community.icon} />
                  </div>
                </div>

                <div className="rk-home-community-content">
                  <h3>{community.title}</h3>

                  <p>{community.description}</p>

                  <ul>
                    {community.features.map((feature) => (
                      <li key={feature}>
                        <span aria-hidden="true">✓</span>
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Closing section */}
      <section
        className="rk-home-closing"
        aria-labelledby="rk-closing-title"
      >
        <div className="rk-home-closing-content">
          <h2 id="rk-closing-title">
            Rooted locally.
            <br />
            <em>Growing together.</em>
          </h2>

          <p>
            Discover local produce and build stronger connections
            between farms and professional kitchens.
          </p>

          <button
            className="rk-home-primary-btn"
            type="button"
            onClick={onExploreProducts}
          >
            Explore the marketplace <span aria-hidden="true">↗</span>
          </button>
        </div>

        <svg
          className="rk-home-closing-curve"
          viewBox="0 0 1440 200"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 85 C260 -30 450 45 680 120
               C900 200 1150 155 1440 15
               L1440 200 L0 200 Z"
            fill="#b8d59f"
          />

          <path
            d="M0 125 C260 20 450 85 680 150
               C900 215 1150 140 1440 65
               L1440 200 L0 200 Z"
            fill="#277d3b"
          />

          <path
            d="M0 165 C290 65 480 125 720 180
               C980 230 1190 155 1440 115
               L1440 200 L0 200 Z"
            fill="#18482f"
          />
        </svg>
      </section>

      {/* Footer */}
      <footer className="rk-home-footer">
        <span className="rk-home-footer-brand">rekolta.</span>

        <p>Connecting local harvests with professional kitchens.</p>

        <span className="rk-home-footer-tagline">
          LOCAL ROOTS · SHARED FUTURE
        </span>
      </footer>
    </main>
  );
}
