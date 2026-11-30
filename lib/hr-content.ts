export const hrTopics = [
  {
    slug: 'employee-engagement',
    number: '01',
    title: 'Employee Engagement & Wellbeing',
    short: 'Create a workplace where people feel heard, supported and able to contribute.',
    image: '/images/hr-employee-engagement.webp',
    audience: 'For organisations seeking a clearer understanding of employee experience and practical ways to strengthen connection, trust and wellbeing.',
    challenge: 'Engagement is shaped by everyday work: how people are heard, how managers respond and whether support feels meaningful. We help you identify what matters most to your teams and turn insight into action.',
    focus: ['Employee listening and engagement reviews', 'Manager practices that support connection and trust', 'Wellbeing priorities and practical initiatives', 'Action plans and measures for continued improvement'],
    approach: 'We listen to employees and leaders, review existing initiatives and identify patterns in the experience of work. From there, the TERCEL team shapes a focused plan suited to your culture and capacity.',
    outcome: 'A clearer view of employee needs and a practical path to a healthier, more engaged workplace.'
  },
  {
    slug: 'performance-management',
    number: '02',
    title: 'Performance Management Systems',
    short: 'Make expectations, feedback and development part of a more useful performance rhythm.',
    image: '/images/hr-performance-management.webp',
    audience: 'For growing and established organisations reviewing how goals are set, progress is discussed and performance is developed.',
    challenge: 'A performance system works when people understand what success looks like and managers can hold fair, constructive conversations. We help align the process with the work and the organisation’s goals.',
    focus: ['Goal setting and role expectations', 'Review frameworks and feedback cycles', 'Manager guidance and conversation tools', 'Development planning and implementation support'],
    approach: 'We review the current process and gather perspectives from leaders and employees. The core team then designs a clear framework, tools and adoption plan, with Dr. Vidya providing strategic oversight.',
    outcome: 'A performance approach that supports accountability, meaningful feedback and professional growth.'
  },
  {
    slug: 'hr-transformation',
    number: '03',
    title: 'Process Improvement & HR Transformation',
    short: 'Simplify HR work and build processes that serve people and organisational priorities.',
    image: '/images/hr-hr-transformation.webp',
    audience: 'For organisations navigating growth, change or inconsistency across their people processes.',
    challenge: 'As organisations evolve, HR processes can become fragmented or hard to use. We help find friction, clarify ownership and redesign the moments that matter across the employee journey.',
    focus: ['HR process and employee journey reviews', 'Workflow redesign and clearer responsibilities', 'Change planning and stakeholder alignment', 'Practical implementation and improvement measures'],
    approach: 'We map the current experience, identify where time and effort are lost, and prioritise changes with your stakeholders. Solutions are designed to fit existing teams and systems.',
    outcome: 'More coherent HR processes and a practical roadmap for sustained change.'
  },
  {
    slug: 'policies-compliance',
    number: '04',
    title: 'HR Policies & Compliance',
    short: 'Give people clear guidance and support consistent, responsible HR practice.',
    image: '/images/hr-policies-compliance.webp',
    audience: 'For organisations establishing, updating or bringing greater consistency to their HR policies and procedures.',
    challenge: 'Policies need to be understandable and usable in daily decisions. We help review gaps, clarify language and align internal practice with your organisation’s requirements and applicable obligations.',
    focus: ['Policy and procedure reviews', 'Clear employee and manager guidance', 'Consistency across HR documentation', 'Implementation support and review cycles'],
    approach: 'The TERCEL team reviews current documents and practices with relevant stakeholders, then develops clear policies and rollout guidance. Legal interpretation or sign-off should be provided by qualified counsel where required.',
    outcome: 'A clearer policy framework that helps teams act consistently and know where to find guidance.'
  }
] as const;

export const hrTopicHref = (slug: string) => `/services/hr-consultation/${slug}`;
