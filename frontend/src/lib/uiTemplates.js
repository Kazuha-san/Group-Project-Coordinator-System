import * as templates from '../../../designs/ui_design/index.js'

const titleMap = {
  ai_insights_luminous: 'AI Insights',
  ai_step_generator_streaming: 'AI Step Generator',
  auth_account_setup_luminous: 'Auth Account Setup',
  auth_entry_luminous: 'Auth Entry',
  auth_sign_in_luminous: 'Auth Sign In',
  conflict_feed_luminous: 'Conflict Feed',
  connect_github: 'Connect GitHub',
  drawer_task_detail: 'Task Detail Drawer',
  github_activity_luminous: 'GitHub Activity',
  global_components_style_guide_luminous: 'Global Style Guide',
  kanban_board_luminous: 'Task Manager',
  leader_dashboard_luminous: 'Leader Dashboard',
  member_dashboard_luminous: 'Member Dashboard',
  modal_assign_a_task: 'Assign Task Modal',
  modal_create_project_luminous: 'Create Project Modal',
  modal_raise_conflict: 'Raise Conflict Modal',
  progress_monitor_dashboard: 'Progress Monitor',
  project_hub_luminous: 'Project Hub',
  team_panel_luminous: 'Team Panel',
  timeline_luminous: 'Timeline',
}

export const uiTemplates = Object.entries(templates)
  .map(([key, html]) => {
    // Some templates include `<html class="dark">` — remove dark class so previews default to light mode
    const cleaned = typeof html === 'string' ? html.replace(/class=("|')dark\1/gi, '') : html
    return {
      id: key,
      title: titleMap[key] || key,
      html: cleaned,
    }
  })
  .sort((a, b) => a.title.localeCompare(b.title))

export default uiTemplates
