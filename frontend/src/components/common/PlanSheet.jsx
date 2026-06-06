import { useState, useEffect } from 'react';

export default function PlanSheet({ plan, onPlanUpdate, onExecute }) {
  const [editingPlan, setEditingPlan] = useState(plan);
  const [editingField, setEditingField] = useState(null);
  const [tempValue, setTempValue] = useState('');
  const [memberTasks, setMemberTasks] = useState({});

  // Initialize member tasks mapping
  useEffect(() => {
    if (editingPlan) {
      const tasksByMember = {};
      editingPlan.members.forEach((member, memberIndex) => {
        tasksByMember[memberIndex] = member.assigned_task_indices || [];
      });
      setMemberTasks(tasksByMember);
    }
  }, [editingPlan]);

  // Update parent when plan changes
  useEffect(() => {
    if (onPlanUpdate) {
      onPlanUpdate(editingPlan);
    }
  }, [editingPlan, onPlanUpdate]);

  // Start editing a field
  const startEditing = (fieldPath, value) => {
    setEditingField(fieldPath);
    setTempValue(value);
  };

  // Save edited field
  const saveEdit = () => {
    if (!editingField || tempValue === '') return;

    const [section, index, subfield] = editingField.split('.');
    
    setEditingPlan(prev => {
      const newPlan = JSON.parse(JSON.stringify(prev));
      
      if (section === 'project') {
        if (subfield) {
          newPlan.project[subfield] = tempValue;
        }
      } else if (section === 'tasks' && index !== undefined) {
        const taskIndex = parseInt(index);
        if (subfield) {
          newPlan.tasks[taskIndex][subfield] = tempValue;
        }
      } else if (section === 'members' && index !== undefined) {
        const memberIndex = parseInt(index);
        if (subfield) {
          newPlan.members[memberIndex][subfield] = tempValue;
        }
      }
      
      return newPlan;
    });

    setEditingField(null);
    setTempValue('');
  };

  // Cancel editing
  const cancelEdit = () => {
    setEditingField(null);
    setTempValue('');
  };

  // Handle key press in edit mode
  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      saveEdit();
    } else if (e.key === 'Escape') {
      cancelEdit();
    }
  };

  // Add a task to a specific member
  const addTaskToMember = (memberIndex) => {
    const newTask = {
      title: 'New Task',
      description: 'Task description',
      due_date: editingPlan.project.deadline,
      priority: 'medium',
      ai_suggested: false,
      reasoning: ''
    };

    setEditingPlan(prev => {
      const newPlan = JSON.parse(JSON.stringify(prev));
      newPlan.tasks.push(newTask);
      return newPlan;
    });

    setMemberTasks(prev => ({
      ...prev,
      [memberIndex]: [...(prev[memberIndex] || []), editingPlan.tasks.length]
    }));
  };

  // Remove a task
  const removeTask = (taskIndex) => {
    setEditingPlan(prev => {
      const newPlan = JSON.parse(JSON.stringify(prev));
      newPlan.tasks.splice(taskIndex, 1);
      
      // Update member task indices
      newPlan.members.forEach(member => {
        member.assigned_task_indices = member.assigned_task_indices
          .filter(idx => idx !== taskIndex)
          .map(idx => idx > taskIndex ? idx - 1 : idx);
      });
      
      return newPlan;
    });
  };

  // Update task assignment
  const updateTaskAssignment = (taskIndex, memberIndex, assign) => {
    setEditingPlan(prev => {
      const newPlan = JSON.parse(JSON.stringify(prev));
      
      if (assign) {
        // Add task to member if not already assigned
        if (!newPlan.members[memberIndex].assigned_task_indices.includes(taskIndex)) {
          newPlan.members[memberIndex].assigned_task_indices.push(taskIndex);
        }
      } else {
        // Remove task from member
        newPlan.members[memberIndex].assigned_task_indices = 
          newPlan.members[memberIndex].assigned_task_indices.filter(idx => idx !== taskIndex);
      }
      
      return newPlan;
    });
  };

  // Add a new member
  const addMember = () => {
    setEditingPlan(prev => {
      const newPlan = JSON.parse(JSON.stringify(prev));
      newPlan.members.push({
        username: 'newmember',
        role: 'member',
        expertise: '',
        assigned_task_indices: []
      });
      return newPlan;
    });
  };

  // Remove a member
  const removeMember = (memberIndex) => {
    setEditingPlan(prev => {
      const newPlan = JSON.parse(JSON.stringify(prev));
      newPlan.members.splice(memberIndex, 1);
      return newPlan;
    });
  };

  // Add a new task
  const addTask = () => {
    setEditingPlan(prev => {
      const newPlan = JSON.parse(JSON.stringify(prev));
      newPlan.tasks.push({
        title: 'New Task',
        description: 'Task description',
        due_date: editingPlan.project.deadline,
        priority: 'medium',
        ai_suggested: false,
        reasoning: ''
      });
      return newPlan;
    });
  };

  if (!editingPlan) return null;

  // Calculate summary
  const totalTasks = editingPlan.tasks.length;
  const totalMembers = editingPlan.members.length;
  const aiSuggestedTasks = editingPlan.tasks.filter(task => task.ai_suggested).length;

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-indigo-50 to-purple-50 shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-800">Project Plan</h2>
            <p className="text-sm text-gray-600">Review and edit before proceeding</p>
          </div>
          <div className="text-sm text-gray-700">
            {totalTasks} tasks across {totalMembers} members
            {aiSuggestedTasks > 0 && (
              <span className="ml-2 px-2 py-1 bg-indigo-100 text-indigo-700 rounded-full text-xs">
                {aiSuggestedTasks} AI suggestions
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {/* Project Section */}
        <div className="mb-8">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-4">Project Details</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Project Name</label>
              {editingField === 'project.name' ? (
                <input
                  type="text"
                  value={tempValue}
                  onChange={(e) => setTempValue(e.target.value)}
                  onKeyDown={handleKeyPress}
                  onBlur={saveEdit}
                  className="w-full px-3 py-2 border border-indigo-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  autoFocus
                />
              ) : (
                <div
                  className="px-3 py-2 border border-transparent hover:border-gray-300 rounded-lg cursor-text"
                  onClick={() => startEditing('project.name', editingPlan.project.name)}
                >
                  <span className="text-base font-medium text-gray-800">{editingPlan.project.name}</span>
                </div>
              )}
            </div>
            
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Description</label>
              {editingField === 'project.description' ? (
                <textarea
                  value={tempValue}
                  onChange={(e) => setTempValue(e.target.value)}
                  onKeyDown={handleKeyPress}
                  onBlur={saveEdit}
                  className="w-full px-3 py-2 border border-indigo-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-200 resize-none"
                  rows="3"
                  autoFocus
                />
              ) : (
                <div
                  className="px-3 py-2 border border-transparent hover:border-gray-300 rounded-lg cursor-text"
                  onClick={() => startEditing('project.description', editingPlan.project.description)}
                >
                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{editingPlan.project.description}</p>
                </div>
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Deadline</label>
                {editingField === 'project.deadline' ? (
                  <input
                    type="date"
                    value={tempValue}
                    onChange={(e) => setTempValue(e.target.value)}
                    onKeyDown={handleKeyPress}
                    onBlur={saveEdit}
                    className="w-full px-3 py-2 border border-indigo-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    autoFocus
                  />
                ) : (
                  <div
                    className="px-3 py-2 border border-transparent hover:border-gray-300 rounded-lg cursor-text"
                    onClick={() => startEditing('project.deadline', editingPlan.project.deadline)}
                  >
                    <span className="text-sm text-gray-700">{editingPlan.project.deadline}</span>
                  </div>
                )}
              </div>
              
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">GitHub Repo URL</label>
                {editingField === 'project.github_repo_url' ? (
                  <input
                    type="url"
                    value={tempValue}
                    onChange={(e) => setTempValue(e.target.value)}
                    onKeyDown={handleKeyPress}
                    onBlur={saveEdit}
                    className="w-full px-3 py-2 border border-indigo-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    autoFocus
                  />
                ) : (
                  <div
                    className="px-3 py-2 border border-transparent hover:border-gray-300 rounded-lg cursor-text"
                    onClick={() => startEditing('project.github_repo_url', editingPlan.project.github_repo_url || '')}
                  >
                    <span className="text-sm text-gray-700">
                      {editingPlan.project.github_repo_url || 'Not specified'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Members Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">Team Members</h3>
            <button
              onClick={addMember}
              className="px-3 py-1.5 text-sm bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-lg transition-colors"
            >
              + Add Member
            </button>
          </div>
          
          <div className="space-y-4">
            {editingPlan.members.map((member, memberIndex) => (
              <div key={memberIndex} className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center">
                        <span className="text-sm font-medium text-indigo-600">
                          {member.username.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="flex-1">
                        {editingField === `members.${memberIndex}.username` ? (
                          <input
                            type="text"
                            value={tempValue}
                            onChange={(e) => setTempValue(e.target.value)}
                            onKeyDown={handleKeyPress}
                            onBlur={saveEdit}
                            className="w-full px-2 py-1 border border-indigo-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-200"
                            autoFocus
                          />
                        ) : (
                          <div
                            className="px-2 py-1 border border-transparent hover:border-gray-300 rounded cursor-text"
                            onClick={() => startEditing(`members.${memberIndex}.username`, member.username)}
                          >
                            <span className="font-medium text-gray-800">@{member.username}</span>
                          </div>
                        )}
                        
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`px-2 py-0.5 text-xs rounded-full ${
                            member.role === 'leader' 
                              ? 'bg-purple-100 text-purple-700' 
                              : 'bg-blue-100 text-blue-700'
                          }`}>
                            {member.role.charAt(0).toUpperCase() + member.role.slice(1)}
                          </span>
                          
                          {editingField === `members.${memberIndex}.expertise` ? (
                            <input
                              type="text"
                              value={tempValue}
                              onChange={(e) => setTempValue(e.target.value)}
                              onKeyDown={handleKeyPress}
                              onBlur={saveEdit}
                              className="flex-1 px-2 py-0.5 text-xs border border-indigo-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-200"
                              placeholder="Expertise"
                              autoFocus
                            />
                          ) : (
                            <div
                              className="px-2 py-0.5 text-xs text-gray-600 border border-transparent hover:border-gray-300 rounded cursor-text"
                              onClick={() => startEditing(`members.${memberIndex}.expertise`, member.expertise)}
                            >
                              {member.expertise || 'Add expertise'}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    {/* Assigned Tasks */}
                    <div className="mt-3">
                      <div className="text-xs font-medium text-gray-500 mb-2">Assigned Tasks:</div>
                      <div className="space-y-2">
                        {member.assigned_task_indices.map((taskIndex, i) => {
                          const task = editingPlan.tasks[taskIndex];
                          if (!task) return null;
                          
                          return (
                            <div key={i} className="flex items-center justify-between bg-white rounded-lg p-2 border border-gray-200">
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm text-gray-800">{task.title}</span>
                                  {task.ai_suggested && (
                                    <span className="px-2 py-0.5 text-xs bg-indigo-100 text-indigo-700 rounded-full">
                                      AI Suggested
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-gray-500 mt-1">
                                  Due: {task.due_date} • {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)} Priority
                                </div>
                              </div>
                              <button
                                onClick={() => updateTaskAssignment(taskIndex, memberIndex, false)}
                                className="text-gray-400 hover:text-red-500 p-1"
                                title="Remove assignment"
                              >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              </button>
                            </div>
                          );
                        })}
                        
                        {member.assigned_task_indices.length === 0 && (
                          <div className="text-xs text-gray-400 italic py-1">No tasks assigned yet</div>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {member.role !== 'leader' && (
                    <button
                      onClick={() => removeMember(memberIndex)}
                      className="text-gray-400 hover:text-red-500 p-1"
                      title="Remove member"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  )}
                </div>
                
                <button
                  onClick={() => addTaskToMember(memberIndex)}
                  className="w-full mt-2 px-3 py-1.5 text-sm bg-gray-100 text-gray-600 hover:bg-gray-200 rounded-lg transition-colors flex items-center justify-center gap-1"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Add task to this member
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Tasks Section */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">Tasks</h3>
            <button
              onClick={addTask}
              className="px-3 py-1.5 text-sm bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-lg transition-colors"
            >
              + Add Task
            </button>
          </div>
          
          <div className="space-y-4">
            {editingPlan.tasks.map((task, taskIndex) => (
              <div key={taskIndex} className="bg-white rounded-xl p-4 border border-gray-200">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    {/* Task Title */}
                    <div className="mb-3">
                      {editingField === `tasks.${taskIndex}.title` ? (
                        <input
                          type="text"
                          value={tempValue}
                          onChange={(e) => setTempValue(e.target.value)}
                          onKeyDown={handleKeyPress}
                          onBlur={saveEdit}
                          className="w-full px-3 py-2 text-lg font-medium border border-indigo-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-200"
                          autoFocus
                        />
                      ) : (
                        <div
                          className="px-3 py-2 border border-transparent hover:border-gray-300 rounded-lg cursor-text"
                          onClick={() => startEditing(`tasks.${taskIndex}.title`, task.title)}
                        >
                          <h4 className="text-lg font-medium text-gray-800">{task.title}</h4>
                        </div>
                      )}
                    </div>
                    
                    {/* Task Description */}
                    <div className="mb-4">
                      <label className="block text-xs font-medium text-gray-500 mb-1">Description</label>
                      {editingField === `tasks.${taskIndex}.description` ? (
                        <textarea
                          value={tempValue}
                          onChange={(e) => setTempValue(e.target.value)}
                          onKeyDown={handleKeyPress}
                          onBlur={saveEdit}
                          className="w-full px-3 py-2 border border-indigo-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-200 resize-none"
                          rows="3"
                          autoFocus
                        />
                      ) : (
                        <div
                          className="px-3 py-2 border border-transparent hover:border-gray-300 rounded-lg cursor-text"
                          onClick={() => startEditing(`tasks.${taskIndex}.description`, task.description)}
                        >
                          <p className="text-sm text-gray-700 whitespace-pre-wrap">{task.description}</p>
                        </div>
                      )}
                    </div>
                    
                    {/* Task Details */}
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1">Assignee</label>
                        <select
                          value={editingPlan.members.findIndex(m => m.assigned_task_indices.includes(taskIndex))}
                          onChange={(e) => {
                            const newMemberIndex = parseInt(e.target.value);
                            if (newMemberIndex >= 0) {
                              // Remove from all members first
                              editingPlan.members.forEach((member, idx) => {
                                member.assigned_task_indices = member.assigned_task_indices.filter(i => i !== taskIndex);
                              });
                              // Add to selected member
                              editingPlan.members[newMemberIndex].assigned_task_indices.push(taskIndex);
                              onPlanUpdate({...editingPlan});
                            }
                          }}
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-200"
                        >
                          <option value="-1">Unassigned</option>
                          {editingPlan.members.map((member, idx) => (
                            <option key={idx} value={idx}>
                              @{member.username} ({member.role})
                            </option>
                          ))}
                        </select>
                      </div>
                      
                      <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1">Due Date</label>
                        {editingField === `tasks.${taskIndex}.due_date` ? (
                          <input
                            type="date"
                            value={tempValue}
                            onChange={(e) => setTempValue(e.target.value)}
                            onKeyDown={handleKeyPress}
                            onBlur={saveEdit}
                            className="w-full px-3 py-2 text-sm border border-indigo-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-200"
                            autoFocus
                          />
                        ) : (
                          <div
                            className="px-3 py-2 text-sm border border-transparent hover:border-gray-300 rounded-lg cursor-text"
                            onClick={() => startEditing(`tasks.${taskIndex}.due_date`, task.due_date)}
                          >
                            <span className="text-gray-700">{task.due_date}</span>
                          </div>
                        )}
                      </div>
                      
                      <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1">Priority</label>
                        <select
                          value={task.priority}
                          onChange={(e) => {
                            const newPlan = JSON.parse(JSON.stringify(editingPlan));
                            newPlan.tasks[taskIndex].priority = e.target.value;
                            onPlanUpdate(newPlan);
                          }}
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-200"
                        >
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                        </select>
                      </div>
                    </div>
                    
                    {/* AI Suggested Badge & Reasoning */}
                    {task.ai_suggested && task.reasoning && (
                      <div className="mt-4 p-3 bg-indigo-50 rounded-lg border border-indigo-200">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="px-2 py-0.5 text-xs bg-indigo-100 text-indigo-700 rounded-full font-medium">
                            AI Suggested
                          </span>
                          <span className="text-xs text-indigo-600">Why this was added:</span>
                        </div>
                        <p className="text-sm text-indigo-800">{task.reasoning}</p>
                      </div>
                    )}
                  </div>
                  
                  <button
                    onClick={() => removeTask(taskIndex)}
                    className="text-gray-400 hover:text-red-500 p-1 ml-2"
                    title="Remove task"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer with Proceed button */}
      <div className="px-6 py-4 border-t border-gray-100 bg-white shrink-0">
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-600">
            Ready to create this project with {totalTasks} tasks and {totalMembers} team members?
          </div>
          <button
            onClick={onExecute}
            className="px-8 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-medium rounded-lg hover:shadow-lg transition-all hover:scale-105 active:scale-95"
          >
            Proceed with Setup
          </button>
        </div>
      </div>
    </div>
  );
}