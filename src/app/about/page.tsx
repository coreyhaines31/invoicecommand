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
              Swipe Files, a newsletter where I break down real-world marketing strategies. I also build software
              products on the side because I can&apos;t help myself, and Invoice Command is one of them. You can read
              more about me at <a href="https://corey.co/">corey.co</a>, along with{' '}
              <a href="https://corey.co/projects">everything I&apos;ve built</a>.
            </p>
            <p>
              I&apos;ve spent my whole career in SaaS, first as a marketer inside SaaS companies and now helping them
              grow through Conversion Factory, so the software I build is for the kind of teams I&apos;ve always worked
              with.
            </p>

            <h2>Why I built it</h2>
            <p>
              Sending an invoice shouldn&apos;t mean signing up for an accounting tool. I wanted something you could open
              in a browser, fill in with a live preview, and download as a PDF, with no account.
            </p>
            <p>
              It also handles what comes after: emailing the invoice, card payments, e-signatures on estimates, and an
              API for anyone who&apos;d rather script it. It&apos;s open source, so you can self-host it too.
            </p>

            <h2>The name</h2>
            <p>
              A command is an instruction you give and expect to be carried out. That&apos;s how Invoice Command works:
              say &quot;change client name to ABC Company&quot; in voice mode, or send a request from the CLI or an AI
              agent, and the invoice gets built for you.
            </p>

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
