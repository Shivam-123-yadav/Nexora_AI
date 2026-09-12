export interface AgentDef {
  id: string
  name: string
  role: string
  description: string
  skills: string[]
  color: 'nova' | 'signal' | 'ember'
}

export const agents: AgentDef[] = [
  {
    id: 'research',
    name: 'Research Agent',
    role: 'Finds and verifies',
    description: 'Runs live web research, collects sources, and cross-checks facts before writing a report.',
    skills: ['Web research', 'Source collection', 'Fact comparison', 'Report writing'],
    color: 'signal',
  },
  {
    id: 'coding',
    name: 'Coding Agent',
    role: 'Ships and reviews code',
    description: 'Generates, debugs, and refactors code, then writes the tests and docs to go with it.',
    skills: ['Code generation', 'Debugging', 'Refactoring', 'Test generation'],
    color: 'nova',
  },
  {
    id: 'document',
    name: 'Document Agent',
    role: 'Reads your files',
    description: 'Understands PDFs, DOCX, CSV and XLSX, and answers questions grounded in the source.',
    skills: ['PDF & DOCX analysis', 'Summarization', 'Data extraction', 'Comparison'],
    color: 'nova',
  },
  {
    id: 'writing',
    name: 'Writing Agent',
    role: 'Drafts in your voice',
    description: 'Produces blogs, emails, resumes and marketing copy tuned to tone and audience.',
    skills: ['Blog & email', 'Resume & docs', 'Marketing copy', 'Social content'],
    color: 'ember',
  },
  {
    id: 'creative',
    name: 'Creative Agent',
    role: 'Generates and edits visuals',
    description: 'Turns prompts into images, edits existing ones, and explores creative concepts fast.',
    skills: ['Image generation', 'Image editing', 'Concepting', 'Video workflows'],
    color: 'signal',
  },
  {
    id: 'data',
    name: 'Data Agent',
    role: 'Turns rows into answers',
    description: 'Cleans messy spreadsheets, builds charts, and writes the SQL to get there.',
    skills: ['Data cleaning', 'Charts', 'SQL generation', 'Insights'],
    color: 'nova',
  },
  {
    id: 'planning',
    name: 'Planning Agent',
    role: 'Breaks work into steps',
    description: 'Decomposes goals into a plan, a roadmap, and a workflow the other agents can run.',
    skills: ['Task decomposition', 'Roadmaps', 'Workflows'],
    color: 'ember',
  },
  {
    id: 'critic',
    name: 'Critic Agent',
    role: 'Checks the work',
    description: 'Verifies output quality, flags errors, and scores results before you ever see them.',
    skills: ['Verification', 'Error detection', 'Quality scoring'],
    color: 'signal',
  },
]

export interface PlanDef {
  id: string
  name: string
  price: string
  cadence: string
  description: string
  features: string[]
  highlighted?: boolean
  cta: string
}

export const plans: PlanDef[] = [
  {
    id: 'free',
    name: 'Free',
    price: '₹0',
    cadence: 'forever',
    description: 'Get a feel for the orchestrator with light, everyday tasks.',
    features: [
      '200 credits / month',
      'Access to fast models',
      '1 GB document storage',
      'Nexora Memory (basic)',
      'Community support',
    ],
    cta: 'Start for free',
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '₹299',
    cadence: '/ month',
    description: 'For builders who run research, code, and content through Nexora daily.',
    features: [
      '5,000 credits / month',
      'Access to advanced models',
      'AI Council on complex tasks',
      '50 GB document storage',
      'Custom agents & workflows',
      'Priority routing',
    ],
    highlighted: true,
    cta: 'Start free trial',
  },
  {
    id: 'power',
    name: 'Power',
    price: '₹699',
    cadence: '/ month',
    description: 'Maximum monthly capacity for teams and power users who need deeper AI throughput.',
    features: [
      '20,000 credits / month',
      'Everything in Pro',
      'Shared projects & memory',
      'Role-based access control',
      'Usage analytics per member',
      'Dedicated support',
    ],
    cta: 'Upgrade to Power',
  },
]

export const orchestratorSteps = [
  'Understand goal',
  'Plan the task',
  'Select model',
  'Select tools',
  'Execute',
  'Verify',
  'Improve',
] as const
