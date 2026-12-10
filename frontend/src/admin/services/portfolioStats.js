import {
  Briefcase,
  Cpu,
  GraduationCap,
  Inbox,
  Layers,
  UserCircle,
} from 'lucide-react'
import { MAX_PROJECTS } from '../../data/projects'
import {
  getAdminCredentials,
  getCareerRecords,
  getContactMessages,
  getEducationRecords,
  getHeroContent,
  getProjectsData,
  getSkillsData,
} from '../../shared/storage/portfolioStorage'

/**
 * Derives dashboard statistics strictly from existing portfolio data modules
 * and shared local storage. Never fabricates counts or records.
 */
export function getPortfolioStatistics() {
  const projects = getProjectsData()
  const projectCount = projects.length
  const careerRecords = getCareerRecords()
  const educationRecords = getEducationRecords()
  const skillsData = getSkillsData()
  const techSkillCount =
    (skillsData.tech?.frontend?.length || 0) +
    (skillsData.tech?.backend?.length || 0) +
    (skillsData.tech?.tools?.length || 0)
  const workflowCount = skillsData.automations?.length || 0
  const totalSkillsWorkflow = techSkillCount + workflowCount
  const messages = getContactMessages()
  const unreadMessages = messages.filter((m) => !m.read && !m.archived).length
  const hero = getHeroContent()
  const visibleSocialCount = (hero.socialLinks || []).filter(
    (link) => link.visible !== false,
  ).length

  return [
    {
      id: 'projects',
      label: 'Projects',
      value: projectCount,
      available: true,
      statusText: `${projectCount} of ${MAX_PROJECTS} slots used`,
      source: 'Projects',
      route: '/admin/projects',
      icon: Layers,
    },
    {
      id: 'education',
      label: 'Education',
      value: educationRecords.length,
      available: true,
      statusText:
        educationRecords.length === 0
          ? 'No education milestones yet'
          : `${educationRecords.length} ${
              educationRecords.length === 1 ? 'milestone' : 'milestones'
            }`,
      source: 'About & Education',
      route: '/admin/about',
      icon: GraduationCap,
    },
    {
      id: 'career',
      label: 'Career',
      value: careerRecords.length,
      available: true,
      statusText:
        careerRecords.length === 0
          ? 'No career entries yet'
          : `${careerRecords.length} ${
              careerRecords.length === 1 ? 'record' : 'records'
            }`,
      source: 'Career',
      route: '/admin/career',
      icon: Briefcase,
    },
    {
      id: 'skills-workflow',
      label: 'Skills & Workflow',
      value: totalSkillsWorkflow,
      available: true,
      statusText:
        totalSkillsWorkflow === 0
          ? 'No skills or workflows yet'
          : `${techSkillCount} skills · ${workflowCount} workflows`,
      source: 'Skills & Workflow',
      route: '/admin/skills-workflow',
      icon: Cpu,
    },
    {
      id: 'messages',
      label: 'Contact Messages',
      value: messages.length,
      available: true,
      statusText:
        messages.length === 0
          ? 'No messages received yet'
          : `${unreadMessages} unread · ${messages.length} total`,
      source: 'Contact Inbox',
      route: '/admin/contact',
      icon: Inbox,
    },
    {
      id: 'profile',
      label: 'Profile & Links',
      value: visibleSocialCount,
      available: true,
      statusText:
        visibleSocialCount === 0
          ? 'No active social links'
          : `${visibleSocialCount} active ${
              visibleSocialCount === 1 ? 'social link' : 'social links'
            }`,
      source: 'Profile & Hero',
      route: '/admin/profile',
      icon: UserCircle,
    },
  ]
}

export function getPortfolioSectionOverview() {
  const projectCount = getProjectsData().length
  const careerCount = getCareerRecords().length
  const educationCount = getEducationRecords().length
  const skillsData = getSkillsData()
  const totalSkills =
    (skillsData.tech?.frontend?.length || 0) +
    (skillsData.tech?.backend?.length || 0) +
    (skillsData.tech?.tools?.length || 0) +
    (skillsData.automations?.length || 0)
  const messages = getContactMessages()
  const unreadMessages = messages.filter((m) => !m.read && !m.archived).length

  return [
    {
      id: 'about',
      name: 'About & Education',
      route: '/admin/about',
      state: educationCount > 0 ? `${educationCount} Edu` : 'Configured',
      tone: 'active',
      source: 'src/sections/About.jsx',
    },
    {
      id: 'career',
      name: 'Career',
      route: '/admin/career',
      state: careerCount > 0 ? `${careerCount} Entries` : 'Empty Data (0)',
      tone: careerCount > 0 ? 'active' : 'muted',
      source: 'src/sections/Career.jsx',
    },
    {
      id: 'projects',
      name: 'Projects',
      route: '/admin/projects',
      state: projectCount > 0 ? `${projectCount} Entries` : 'Empty Data (0)',
      tone: projectCount > 0 ? 'active' : 'muted',
      source: 'src/sections/Projects.jsx',
    },
    {
      id: 'skills-workflow',
      name: 'Skills & Workflow',
      route: '/admin/skills-workflow',
      state: totalSkills > 0 ? `${totalSkills} Entries` : 'Empty Data (0)',
      tone: totalSkills > 0 ? 'active' : 'muted',
      source: 'src/sections/Skills.jsx',
    },
    {
      id: 'contact',
      name: 'Contact',
      route: '/admin/contact',
      state:
        unreadMessages > 0
          ? `${unreadMessages} Unread`
          : messages.length > 0
            ? `${messages.length} Messages`
            : 'Configured',
      tone: 'active',
      source: 'src/sections/Contact.jsx',
    },
    {
      id: 'profile',
      name: 'Profile & Hero',
      route: '/admin/profile',
      state: 'Configured',
      tone: 'active',
      source: 'src/sections/Hero.jsx',
    },
  ]
}

/**
 * Builds a real chronological activity list from stored timestamps
 * (contact submissions, portfolio items, and account updates).
 */
export function getRecentActivity(limit = 5) {
  const entries = []

  getContactMessages().forEach((msg) => {
    if (msg.submittedAt) {
      entries.push({
        id: `msg-${msg.id}`,
        title: `Message from ${msg.name || 'Visitor'}`,
        meta: msg.subject || 'Contact inquiry',
        timestamp: msg.submittedAt,
        route: '/admin/contact',
        badge: msg.read ? 'Read' : 'Unread',
        tone: msg.read ? 'muted' : 'active',
      })
    }
  })

  getProjectsData().forEach((proj) => {
    if (proj.createdAt) {
      entries.push({
        id: `proj-${proj.id}`,
        title: `Project: ${proj.title}`,
        meta: proj.mainTech || proj.category || 'Projects',
        timestamp: proj.createdAt,
        route: '/admin/projects',
        badge: 'Project',
        tone: 'active',
      })
    }
  })

  getCareerRecords().forEach((item) => {
    if (item.createdAt) {
      entries.push({
        id: `career-${item.id}`,
        title: `Career: ${item.jobTitle}`,
        meta: item.companyName || 'Career milestone',
        timestamp: item.createdAt,
        route: '/admin/career',
        badge: 'Career',
        tone: 'active',
      })
    }
  })

  getEducationRecords().forEach((edu) => {
    if (edu.createdAt) {
      entries.push({
        id: `edu-${edu.id}`,
        title: `Education: ${edu.qualification}`,
        meta: edu.institution || 'Academic milestone',
        timestamp: edu.createdAt,
        route: '/admin/about',
        badge: 'Education',
        tone: 'active',
      })
    }
  })

  const creds = getAdminCredentials()
  if (creds.updatedAt) {
    entries.push({
      id: 'admin-creds',
      title: 'Admin credentials updated',
      meta: creds.email || 'Account & Security',
      timestamp: creds.updatedAt,
      route: '/admin/profile',
      badge: 'Security',
      tone: 'active',
    })
  }

  return entries
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
    .slice(0, limit)
}

export const QUICK_NAVIGATION_ACTIONS = [
  {
    label: 'About & Education',
    route: '/admin/about',
    hint: 'Bio, portrait & timeline',
  },
  {
    label: 'Career',
    route: '/admin/career',
    hint: 'Timeline & milestones',
  },
  {
    label: 'Projects',
    route: '/admin/projects',
    hint: 'Portfolio showcase',
  },
  {
    label: 'Skills & Workflow',
    route: '/admin/skills-workflow',
    hint: 'Tech stack & automations',
  },
  {
    label: 'Contact & Inbox',
    route: '/admin/contact',
    hint: 'Messages & settings',
  },
  {
    label: 'Profile & Hero',
    route: '/admin/profile',
    hint: 'Portrait & social links',
  },
]
