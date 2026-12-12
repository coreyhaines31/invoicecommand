import { Metadata } from 'next'
import Link from 'next/link'
import { Logo } from '@/components/logo'
import { SiteFamilyLinks } from '@/components/site-family-links'

const URL = 'https://invoicecommand.com/about'
const DESCRIPTION =
  'Who makes Invoice Command, the free, open-source invoice generator, and the other software Corey Haines builds.'

export const metadata: Metadata = {
  title: 'About | Invoice Command',
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: {
    title: 'About | Invoice Command',
    description: DESCRIPTION,
    url: URL,
    type: 'website',
  },
}

const RELATED = [
  { href: 'https://customerrail.com/', name: 'Customer Rail', blurb: 'a CRM for product-led SaaS.' },
  { href: 'https://keepkudos.com/', name: 'Kudos', blurb: 'track your wins.' },
  { href: 'https://whowouldbuy.com/', name: 'Who Would Buy', blurb: 'acquirers for your SaaS.' },
]

// Same header and prose styles as the legal and blog pages.
export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      <nav className="container mx-auto p-4 mb-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <Logo width={24} height={24} className="text-primary" />
            <span className="text-lg font-semibold text-foreground">Invoice Command</span>
          </Link>
        </div>
      </nav>

      <article className="container mx-auto p-4">
        <div className="max-w-3xl mx-auto">
          <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground mb-4">
            <Link href="/" className="hover:text-primary">Home</Link>
            <span className="mx-2">/</span>
            <span className="text-foreground">About</span>
          </nav>

          <header className="mb-8">
            <h1 className="text-4xl font-bold text-foreground mb-4">About Invoice Command</h1>
          </header>

          <div className="prose prose-neutral dark:prose-invert max-w-none prose-headings:text-foreground prose-p:text-muted-foreground prose-a:text-primary prose-strong:text-foreground prose-li:text-muted-foreground">
            <p>
              Invoice Command is a free, open-source invoicing app. Build an invoice in your browser with a live
              preview, dictate it by voice, download a PDF, email it, and get paid by card. No account needed to{' '}
              <Link href="/">make your first invoice</Link>.
            </p>

            <h2>Who makes it</h2>
            <p>
              I&apos;m Corey Haines. I run Conversion Factory, a marketing agency for B2B SaaS companies, and I write
              Swipe Files, a newsletter where I break down real-world marketing strategies. I build software products
              on the side because I can&apos;t help myself.
            </p>
            <p>
              You can read more about me at <a href="https://corey.co/">corey.co</a> or see{' '}
              <a href="https://corey.co/projects">everything I&apos;m building</a>.
            </p>

            <h2>Why I built it</h2>
            {/* TODO(Corey): why I built Invoice Command. Not found in the repo or the vault; don't guess. */}
            <p>TODO(Corey): why I built Invoice Command</p>

            <h2>The name</h2>
            {/* TODO(Corey): meaning of the name Invoice Command. Not found in the repo or the vault; don't guess. */}
            <p>TODO(Corey): meaning of the name Invoice Command</p>

            <h2>More software by Corey</h2>
            <ul>
              {RELATED.map((item) => (
                <li key={item.href}>
                  <a href={item.href}>{item.name}</a>: {item.blurb}
                </li>
              ))}
            </ul>
            <p>
              The rest are on <a href="https://corey.co/projects#saas-business-tools">my projects page</a>.
            </p>
          </div>

          <footer className="mt-12 pt-8 border-t border-border flex flex-col items-center gap-4">
            <nav aria-label="Legal" className="flex gap-4 text-sm text-muted-foreground">
              <Link href="/privacy" className="hover:text-primary">Privacy Policy</Link>
              <Link href="/terms" className="hover:text-primary">Terms of Service</Link>
            </nav>
            <SiteFamilyLinks />
          </footer>
        </div>
      </article>
    </div>
  )
}
