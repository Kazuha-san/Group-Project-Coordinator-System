first of all analyze the workflow.png image and understand the whole workflow of the app. then plan accordingly.

after analyze you will get like it
                    ┌────────────────────┐
                    │     LOGIN PAGE     │
                    └─────────┬──────────┘
                              │
          ┌───────────────────┴───────────────────┐
          │                                       │
  ┌───────▼────────┐                    ┌────────▼────────┐
  │ Existing User  │                    │    New User     │
  │ Login          │                    │ Signup           │
  └───────┬────────┘                    └────────┬────────┘
          │                                      │
          └──────────────────┬───────────────────┘
                             │
                  ┌──────────▼──────────┐
                  │   PROJECT VIEW      │
                  │---------------------│
                  │ • Your Projects     │
                  │ • Assigned Projects │
                  │ • New Project       │
                  └──────────┬──────────┘
                             │
         ┌───────────────────┴───────────────────┐
         │                                       │
 ┌───────▼────────┐                     ┌────────▼────────┐
 │ Leader Dashboard│                    │ Team Dashboard  │
 └────────────────┘                     └─────────────────┘

 Leader Dashboard
│
├── Progress Dashboard
├── Task Management
├── Team Management
├── AI Insights
│     ├── Bottleneck Detection
│     └── Project Summarizer
├── Conflict Center
├── GitHub Monitor
└── Timeline Management


Team Dashboard
│
├── Team Overview
├── Assigned Tasks
├── Timeline View
├── GitHub Monitor
└── Conflict Feed

1. make the login from [frontend sagar](<old data & info/frontend sagar/src/pages/LoginPage.jsx>)
2. make create username from (<old data & info/stitch/projectsync_new_user_setup>)
3.  make project view form "(<old data & info/project_selection.html>)" and it should be in 2 card both are on the sided and seperated by heading
i want that first card is for your projects and the second card is for assigned projects and on the top of them heading for both of them should be there 
3.1 for create project button make from stitch folder  (<old data & info/stitch/create_project_step_1_final>) and (<old data & info/stitch/create_project_step_2_final>)
4. then after loging in and select project the user will be redirected to the project dashboard. on the basis of which he select project whether it is leader dashboard or team dashboard
5. for leader Dashboard 
5.1 side has the below options
5.1.1 Progress Dashboard 
5.1.2 Task Management
5.1.3 Team Management
5.1.4 AI Insights
5.1.4.1 Bottleneck Detection
5.1.4.2 Project Summarizer
5.1.5 Conflict feed
5.1.6 GitHub Monitor
5.1.7 Timeline Management

instrctions for designing the ui :-
5.1.1 Project Dashboard from stitch (<old data & info/stitch/project_coordinator_dashboard>)
but you have to remove the new milestone button which is below the navbar

5.1.2 Task Management from stitch (<old data & info/stitch/kanban_board_professional_hybrid>)   that tasks are dragable from one column to another column
ex . pending, in_progress, completed it should be dynamic
 and on the click of create task button it is for create task -    (<old data & info/stitch/create_task_modal>)

5.1.3 Team Management from (<old data & info/frontend Nasir/src/pages/TeamManagement.jsx>) and on the click of  invite to project is from stitch (<old data & info/stitch/team_management_integrated_view>)
after project is dynamic it should be the name of project

5.1.4 AI Insights from 
[text](<old data & info/ai_insighter_ui.html>)

5.1.5 Conflict feed from stitch (<old data & info/stitch/conflict_feed_priority_card_stream>)
 and on the click of any conflit the detailed window should be as (<old data & info/stitch/conflict_detail_collaborative_resolution>)

5.1.6 GitHub Monitor from stitch [<old data & info/stitch/github_integration_dashboard>)](<old data & info/stitch/github_monitoring_developer_pro>)

5.1.7 Timeline Management from stitch [(<old data & info/stitch/timeline_management_page>)](<old data & info/stitch/personal_progress_member_view>)



5.1.8 chatbot that is located on the right bottom is from - (<old data & info/stitch/ai_assistant_collaborative_pulse>) and it should be on every screen 

for user that is on the right top of navbar
on the click of user - [text](<old data & info/stitch/User_dropdown.html>)
and on the click of view profile the window should be as (<old data & info/stitch/View_Profile.html>)

and notification from (<old data & info/stitch/Notification>)



6. for team dashboard
6.1 Team Overview
6.2 Assigned Tasks
6.3 Timeline View
6.4 GitHub Monitor
6.5 Conflict Feed
 

instrctions for designing the ui :-

6.1 Team Overview from stitch [text](<old data & info/stitch/team_dashboard_updated_navigation>)

6.2 Assigned Tasks from stitch (<old data & info/stitch/assigned_tasks_modal_interaction>)
and then on the click of the task it should be as [text](<old data & info/stitch/update_progress_with_details_references>)

6.3 Timeline View from stitch [text](<old data & info/stitch/timeline_chronos_grid>)

6.4 GitHub Monitor from stitch [<old data & info/stitch/github_integration_dashboard>)](<old data & info/stitch/github_monitoring_developer_pro>)

6.5 Conflict Feed from stitch (<old data & info/stitch/conflict_feed_priority_card_stream>)
and after then on click of conflict the detailed window should be as [text](<old data & info/stitch/conflict_detail_collaborative_resolution>)

 








very important part :--
************************
read the (DESIGN_GUIDE.md) file and analyze it 



and


our goal is :- Create a React App
1. use already available code from the folder 
2. refer to design_guide.md for code shell logic and also read it properly 
3. make sure all buttons and widges works properly after the integration of backend with frontend 
4. all functions and are operational  
5. make website dynamic and create a React JS App workable also comments the components where should what intergration will happen  
6. all logic are implemented



