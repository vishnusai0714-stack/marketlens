import { normalizeWebsite, toNameKey } from '../src/lib/normalize.js';
import { prisma } from '../src/lib/prisma.js';

interface SeedCompetitor {
  name: string;
  website: string;
  industry: string;
  location: string;
  description: string;
  services: string[];
  technologies: string[];
}

const competitors: SeedCompetitor[] = [
  {
    name: 'Northbeam Analytics',
    website: 'https://northbeamanalytics.com',
    industry: 'Product Analytics',
    location: 'Austin, United States',
    description:
      'Product analytics platform helping SaaS teams understand activation, retention and feature adoption in real time.',
    services: [
      'Market Intelligence',
      'Product Analytics',
      'Real-time Dashboards',
      'Customer Segmentation',
      'API Access',
    ],
    technologies: ['React', 'Node.js', 'PostgreSQL', 'Snowflake'],
  },
  {
    name: 'SignalStack',
    website: 'https://signalstack.io',
    industry: 'Product Analytics',
    location: 'London, United Kingdom',
    description:
      'Market intelligence workspace that benchmarks competitors and turns fragmented market signals into weekly briefings.',
    services: [
      'Market Intelligence',
      'Competitor Benchmarking',
      'Data Visualisation',
      'Custom Reporting',
    ],
    technologies: ['TypeScript', 'Python', 'AWS', 'Looker'],
  },
  {
    name: 'Veridian Labs',
    website: 'https://veridianlabs.ai',
    industry: 'AI & Machine Learning',
    location: 'Berlin, Germany',
    description:
      'Applied AI studio building forecasting and research copilots for strategy teams in regulated industries.',
    services: ['AI Insights', 'Predictive Forecasting', 'Market Intelligence', 'API Access'],
    technologies: ['Python', 'OpenAI API', 'TensorFlow', 'Kubernetes'],
  },
  {
    name: 'Cortexa AI',
    website: 'https://cortexa.ai',
    industry: 'AI & Machine Learning',
    location: 'Toronto, Canada',
    description:
      'Customer intelligence platform that segments accounts and automates research workflows with large language models.',
    services: [
      'AI Insights',
      'Customer Segmentation',
      'Workflow Automation',
      'Custom Reporting',
    ],
    technologies: ['Python', 'OpenAI API', 'Google Cloud', 'Redis'],
  },
  {
    name: 'Quantifi',
    website: 'https://quantifi.finance',
    industry: 'Fintech',
    location: 'London, United Kingdom',
    description:
      'Forecasting and market monitoring suite for treasury and investment teams across European markets.',
    services: [
      'Predictive Forecasting',
      'Market Intelligence',
      'API Access',
      'Enterprise SSO',
    ],
    technologies: ['TypeScript', 'Node.js', 'PostgreSQL', 'Stripe'],
  },
  {
    name: 'Ledgerly',
    website: 'https://ledgerly.co',
    industry: 'Fintech',
    location: 'Singapore',
    description:
      'Real-time financial dashboards and reconciliation automation for high-growth finance operations teams.',
    services: [
      'Real-time Dashboards',
      'Data Visualisation',
      'Workflow Automation',
      'Enterprise SSO',
    ],
    technologies: ['React', 'GraphQL', 'PostgreSQL', 'AWS'],
  },
  {
    name: 'StackForge',
    website: 'https://stackforge.dev',
    industry: 'Developer Tools',
    location: 'Bengaluru, India',
    description:
      'Developer platform offering hosted preview environments, API tooling and workflow automation for product teams.',
    services: ['API Access', 'Workflow Automation', 'Real-time Dashboards', 'Cloud Hosting'],
    technologies: ['TypeScript', 'Node.js', 'Docker', 'Kubernetes'],
  },
  {
    name: 'Orbit CRM',
    website: 'https://orbitcrm.com',
    industry: 'SaaS',
    location: 'Toronto, Canada',
    description:
      'Revenue CRM that unifies account research, lead scoring and pipeline intelligence in one workspace.',
    services: [
      'CRM Integration',
      'Lead Scoring',
      'Customer Segmentation',
      'Workflow Automation',
    ],
    technologies: ['React', 'Node.js', 'PostgreSQL', 'Salesforce'],
  },
  {
    name: 'Lumen Health',
    website: 'https://lumenhealth.io',
    industry: 'Healthtech',
    location: 'Boston, United States',
    description:
      'Clinical intelligence platform helping providers forecast demand and visualise population health outcomes.',
    services: [
      'Predictive Forecasting',
      'Data Visualisation',
      'Enterprise SSO',
      'API Access',
    ],
    technologies: ['Python', 'AWS', 'PostgreSQL', 'TensorFlow'],
  },
  {
    name: 'TerraGrid',
    website: 'https://terragrid.energy',
    industry: 'Cleantech',
    location: 'Amsterdam, Netherlands',
    description:
      'Energy analytics platform monitoring grid demand and modelling transition scenarios for utilities.',
    services: [
      'Real-time Dashboards',
      'Predictive Forecasting',
      'Data Visualisation',
      'Market Intelligence',
    ],
    technologies: ['Python', 'Kafka', 'Snowflake', 'Google Cloud'],
  },
  {
    name: 'Nimbus Security',
    website: 'https://nimbussecurity.io',
    industry: 'Cybersecurity',
    location: 'Tel Aviv, Israel',
    description:
      'Continuous threat monitoring and AI-assisted incident triage for cloud-native security teams.',
    services: ['Website Monitoring', 'API Access', 'Enterprise SSO', 'AI Insights'],
    technologies: ['Go', 'PostgreSQL', 'Kafka', 'Kubernetes', 'AWS'],
  },
  {
    name: 'Atlas Cloud',
    website: 'https://atlascloud.dev',
    industry: 'Cloud Infrastructure',
    location: 'Seattle, United States',
    description:
      'Managed cloud platform simplifying container orchestration, observability and warehouse connectivity.',
    services: ['Cloud Hosting', 'API Access', 'Data Warehousing', 'Real-time Dashboards'],
    technologies: ['Kubernetes', 'Docker', 'PostgreSQL', 'AWS'],
  },
  {
    name: 'Beacon Studio',
    website: 'https://beaconstudio.agency',
    industry: 'Marketing Technology',
    location: 'Dubai, United Arab Emirates',
    description:
      'Growth studio combining audience research, SEO auditing and content strategy for B2B brands.',
    services: ['SEO Auditing', 'Content Strategy', 'Customer Segmentation', 'Custom Reporting'],
    technologies: ['React', 'Node.js', 'HubSpot', 'Segment'],
  },
  {
    name: 'PaperTrail',
    website: 'https://papertrail.app',
    industry: 'Productivity',
    location: 'Melbourne, Australia',
    description:
      'Research workspace that connects meeting notes, market observations and source links for product teams.',
    services: [
      'Workflow Automation',
      'Real-time Dashboards',
      'Custom Reporting',
      'Market Intelligence',
    ],
    technologies: ['TypeScript', 'React', 'PostgreSQL', 'Redis'],
  },
];

async function main(): Promise<void> {
  console.log('Seeding MarketLens demo data...');

  for (const item of competitors) {
    const website = normalizeWebsite(item.website);
    if (!website) throw new Error(`Invalid seed website: ${item.website}`);

    const industryKey = toNameKey(item.industry);
    const industry = await prisma.industry.upsert({
      where: { nameKey: industryKey },
      update: {},
      create: { name: item.industry, nameKey: industryKey },
    });

    const nameKey = toNameKey(item.name);
    const competitor = await prisma.competitor.upsert({
      where: { nameKey },
      update: {
        name: item.name,
        website,
        location: item.location,
        description: item.description,
        industryId: industry.id,
      },
      create: {
        name: item.name,
        nameKey,
        website,
        location: item.location,
        description: item.description,
        industryId: industry.id,
      },
    });

    const serviceIds: string[] = [];
    for (const name of item.services) {
      const service = await prisma.service.upsert({
        where: { nameKey: toNameKey(name) },
        update: {},
        create: { name, nameKey: toNameKey(name) },
      });
      serviceIds.push(service.id);
    }

    const technologyIds: string[] = [];
    for (const name of item.technologies) {
      const technology = await prisma.technology.upsert({
        where: { nameKey: toNameKey(name) },
        update: {},
        create: { name, nameKey: toNameKey(name) },
      });
      technologyIds.push(technology.id);
    }

    await prisma.competitorService.deleteMany({ where: { competitorId: competitor.id } });
    await prisma.competitorTechnology.deleteMany({ where: { competitorId: competitor.id } });

    await prisma.competitorService.createMany({
      data: serviceIds.map((serviceId) => ({ competitorId: competitor.id, serviceId })),
      skipDuplicates: true,
    });
    await prisma.competitorTechnology.createMany({
      data: technologyIds.map((technologyId) => ({ competitorId: competitor.id, technologyId })),
      skipDuplicates: true,
    });
  }

  const [competitorCount, industryCount, serviceCount, technologyCount] = await Promise.all([
    prisma.competitor.count(),
    prisma.industry.count(),
    prisma.service.count(),
    prisma.technology.count(),
  ]);

  console.log(
    `Seed complete: ${competitorCount} competitors, ${industryCount} industries, ${serviceCount} services, ${technologyCount} technologies.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
