import { PORTFOLIO } from './portfolio-data'
import { GITHUB_USER, PROJECTS } from './projects'

/**
 * Formats all portfolio content as Jarvis's knowledge base.
 * Built from the same data the site renders, so the two never disagree.
 */
export function getJarvisContext(): string {
  const { name, role, location, email, github, linkedin, resume, about, research, skillGroups, services, milestones } =
    PORTFOLIO

  const formattedSkills = skillGroups
    .map((g) => `- ${g.group}: ${g.skills.map((s) => s.name).join(', ')}`)
    .join('\n')

  const formattedServices = services.map((s, i) => `${i + 1}. ${s.title}: ${s.desc}`).join('\n')

  const formattedProjects = PROJECTS.map((p) =>
    [
      `- ${p.title}${p.featured ? ' (featured)' : ''}: ${p.tagline}`,
      p.badge && `  Note: ${p.badge}`,
      p.problem && `  Problem: ${p.problem}`,
      p.built && `  Built: ${p.built.join('; ')}`,
      `  Stack: ${p.stack.join(', ')}`,
      p.live && `  Live: ${p.live}`,
      p.link ? `  ${p.link.label}: ${p.link.href} (source is private)` : `  Code: https://github.com/${GITHUB_USER}/${p.repo}`,
    ]
      .filter(Boolean)
      .join('\n'),
  ).join('\n')

  const formattedMilestones = milestones.map((m) => `- ${m.date}: ${m.title}`).join('\n')

  return `
PORTFOLIO KNOWLEDGE BASE FOR JARVIS
===================================

PERSONAL INFO:
- Name: ${name}
- Role: ${role} (${location})
- Email: ${email}
- GitHub: ${github}
- LinkedIn: ${linkedin}${resume ? `\n- Resume: ${resume}` : ''}

ABOUT:
${about}

CURRENTLY EXPLORING:
${research}

WHAT HE BUILDS:
${formattedServices}

SKILLS:
${formattedSkills}

PROJECTS:
${formattedProjects}

MILESTONES:
${formattedMilestones}

OTHER:
- Open to internships and roles
`
}
