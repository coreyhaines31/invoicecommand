import Link from 'next/link'

// Corey's other software and the corey.co hub. Plain followed links, same tab.
const FAMILY = [
  { href: 'https://customerrail.com/', label: 'Customer Rail' },
  { href: 'https://hearthmessaging.com/', label: 'Hearth' },
  { href: 'https://uservalet.com/', label: 'UserValet' },
  { href: 'https://honeywarden.com/', label: 'HoneyWarden' },
  { href: 'https://keepkudos.com/', label: 'Kudos' },
  { href: 'https://whowouldbuy.com/', label: 'Who Would Buy' },
]

export function SiteFamilyLinks() {
  return (
    <div className="flex flex-col items-center gap-3 text-sm text-muted-foreground">
      <nav aria-label="More software by Corey" className="flex flex-col items-center gap-2">
        <span className="font-medium text-foreground">More software by Corey</span>
        <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1">
          {FAMILY.map((link) => (
            <li key={link.href}>
              <a href={link.href} className="hover:text-primary">
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1">
        <li>
          <Link href="/about" className="hover:text-primary">About</Link>
        </li>
        <li>
          <a href="https://corey.co/" className="hover:text-primary">Built by Corey Haines</a>
        </li>
        <li>
          <a href="https://corey.co/projects#saas-business-tools" className="hover:text-primary">More of my projects</a>
        </li>
      </ul>
    </div>
  )
}
