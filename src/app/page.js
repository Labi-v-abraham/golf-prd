export default function Home() {
  return (
    <div className="container" style={{ paddingBottom: '4rem' }}>
      {/* Hero Section */}
      <section className="flex flex-col items-center justify-center animate-fade-in" style={{ minHeight: '80vh', textAlign: 'center' }}>
        <div style={{ padding: '0.5rem 1rem', background: 'rgba(79, 70, 229, 0.1)', color: 'var(--primary)', borderRadius: '100px', fontSize: '0.875rem', fontWeight: 600, marginBottom: '2rem' }}>
          Welcome to the Future of Golf Tracking
        </div>

        <h1 style={{ maxWidth: '800px', marginBottom: '1.5rem' }}>
          Play Golf. <span className="text-gradient">Change the World.</span> Win Big.
        </h1>

        <p className="text-muted" style={{ maxWidth: '600px', fontSize: '1.25rem', marginBottom: '3rem' }}>
          The ultimate subscription platform combining performance tracking, charity fundraising, and a monthly jackpot reward system.
        </p>

        <div className="flex gap-4">
          <a href="/signup" className="btn btn-primary" style={{ padding: '1rem 2rem', fontSize: '1.125rem' }}>
            Start Your Journey
          </a>
          <a href="#how-it-works" className="btn btn-secondary" style={{ padding: '1rem 2rem', fontSize: '1.125rem' }}>
            Learn More
          </a>
        </div>
      </section>

      {/* Features Grid */}
      <section id="how-it-works" className="animate-fade-in delay-1" style={{ marginTop: '2rem' }}>
        <h2 style={{ textAlign: 'center', marginBottom: '3rem' }}>How It Works</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>

          <div className="glass-panel" style={{ padding: '2rem' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.5rem', fontSize: '1.5rem' }}>
              📊
            </div>
            <h3>Track Your Scores</h3>
            <p className="text-muted" style={{ marginTop: '1rem' }}>
              Enter your Stableford scores effortlessly. We keep your last 5 scores to keep your stats fresh and competitive.
            </p>
          </div>

          <div className="glass-panel" style={{ padding: '2rem' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'var(--secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.5rem', fontSize: '1.5rem' }}>
              🤝
            </div>
            <h3>Support Charities</h3>
            <p className="text-muted" style={{ marginTop: '1rem' }}>
              A portion of your subscription goes directly to a charity of your choice. Minimum 10%, but you decide the limit.
            </p>
          </div>

          <div className="glass-panel" style={{ padding: '2rem' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#eab308', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.5rem', fontSize: '1.5rem' }}>
              🏆
            </div>
            <h3>Monthly Prize Draw</h3>
            <p className="text-muted" style={{ marginTop: '1rem' }}>
              Participate in our monthly draws. Match 3, 4, or 5 numbers to win a share of the jackpot. No winner? The pool rolls over.
            </p>
          </div>

        </div>
      </section>

      {/* Footer CTA */}
      <section className="animate-fade-in delay-2" style={{ marginTop: '6rem', textAlign: 'center' }}>
        <div className="glass-panel" style={{ padding: '4rem 2rem', background: 'linear-gradient(to right, rgba(79, 70, 229, 0.1), rgba(16, 185, 129, 0.1))' }}>
          <h2 style={{ marginBottom: '1rem' }}>Ready to Elevate Your Game?</h2>
          <p className="text-muted" style={{ maxWidth: '500px', margin: '0 auto 2rem auto' }}>
            Join a community of modern golfers making an impact on the course and in the world.
          </p>
          <a href="/signup" className="btn btn-primary" style={{ padding: '1rem 2.5rem', fontSize: '1.125rem' }}>
            Subscribe Now
          </a>
        </div>
      </section>
    </div>
  );
}
