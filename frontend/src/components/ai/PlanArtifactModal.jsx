import { useState } from 'react';

export default function PlanArtifactModal({ plan, onClose, onProceed, onRequestChanges }) {
  const [sectionComments, setSectionComments] = useState({
    project: '',
    members: '',
    tasks: '',
  });
  const [generalNote, setGeneralNote] = useState('');

  const handleCommentChange = (sectionKey, value) => {
    setSectionComments(prev => ({
      ...prev,
      [sectionKey]: value
    }));
  };

  const hasComments = Object.values(sectionComments).some(c => c.trim()) || generalNote.trim();

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center"
         style={{ backgroundColor: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(6px)' }}>
      
      <div style={{ width: '900px', height: '85vh', maxWidth: '95vw', maxHeight: '90vh',
                    backgroundColor: '#ffffff', borderRadius: '16px',
                    border: '1px solid #c7c4d8', display: 'flex', flexDirection: 'column',
                    overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>

        {/* Header */}
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #c7c4d8',
                      backgroundColor: '#ffffff' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#131b2e', marginBottom: '4px' }}>
                Review Project Plan
              </h2>
              <p style={{ fontSize: '13px', color: '#515f74' }}>
                Review the plan and add comments before proceeding
              </p>
            </div>
            <button onClick={onClose}
                    style={{ background: 'none', border: 'none', cursor: 'pointer',
                             fontSize: '24px', color: '#515f74' }}>
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
          
          {/* General note */}
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, 
                          color: '#131b2e', marginBottom: '8px' }}>
              General Notes
            </label>
            <textarea
              value={generalNote}
              onChange={e => setGeneralNote(e.target.value)}
              placeholder="Any general feedback or notes about the plan..."
              style={{ width: '100%', minHeight: '80px', border: '1px solid #c7c4d8',
                       borderRadius: '10px', padding: '12px', fontSize: '14px',
                       color: '#131b2e', resize: 'vertical', outline: 'none' }}
            />
          </div>

          {/* PROJECT Section */}
          <Section title="PROJECT" sectionKey="project" comments={sectionComments} onComment={handleCommentChange}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <p style={{ fontSize: '13px', fontWeight: 600, color: '#515f74', marginBottom: '4px' }}>Name</p>
                <p style={{ fontSize: '14px', color: '#131b2e' }}>{plan.project?.name || 'Untitled'}</p>
              </div>
              <div>
                <p style={{ fontSize: '13px', fontWeight: 600, color: '#515f74', marginBottom: '4px' }}>Type</p>
                <p style={{ fontSize: '14px', color: '#131b2e' }}>{plan.project?.project_type || 'software'}</p>
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <p style={{ fontSize: '13px', fontWeight: 600, color: '#515f74', marginBottom: '4px' }}>Description</p>
                <p style={{ fontSize: '14px', color: '#131b2e', lineHeight: '1.6' }}>
                  {plan.project?.description || 'No description provided.'}
                </p>
              </div>
              <div>
                <p style={{ fontSize: '13px', fontWeight: 600, color: '#515f74', marginBottom: '4px' }}>Deadline</p>
                <p style={{ fontSize: '14px', color: '#131b2e' }}>{plan.project?.deadline || 'No deadline'}</p>
              </div>
              <div>
                <p style={{ fontSize: '13px', fontWeight: 600, color: '#515f74', marginBottom: '4px' }}>Connectors</p>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {plan.project?.connectors?.github && (
                    <span style={{ fontSize: '12px', padding: '4px 8px', borderRadius: '6px',
                                  backgroundColor: '#f2f3ff', color: '#4f46e5' }}>
                      GitHub
                    </span>
                  )}
                  {plan.project?.connectors?.drive && (
                    <span style={{ fontSize: '12px', padding: '4px 8px', borderRadius: '6px',
                                  backgroundColor: '#fff7ed', color: '#92400e' }}>
                      Drive
                    </span>
                  )}
                  {(!plan.project?.connectors?.github && !plan.project?.connectors?.drive) && (
                    <span style={{ fontSize: '12px', color: '#6b7280' }}>None</span>
                  )}
                </div>
              </div>
            </div>
          </Section>

          {/* MEMBERS Section */}
          <Section title="MEMBERS" sectionKey="members" comments={sectionComments} onComment={handleCommentChange}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px' }}>
              {plan.members?.map((member, idx) => (
                <div key={idx} style={{ border: '1px solid #c7c4d8', borderRadius: '10px',
                                        padding: '12px', backgroundColor: '#faf8ff' }}>
                  <p style={{ fontSize: '14px', fontWeight: 600, color: '#131b2e', marginBottom: '4px' }}>
                    {member.username}
                  </p>
                  <p style={{ fontSize: '12px', color: '#515f74', marginBottom: '8px' }}>
                    {member.role} · {member.expertise}
                  </p>
                  {member.assigned_task_indices && member.assigned_task_indices.length > 0 && (
                    <div>
                      <p style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', marginBottom: '4px' }}>
                        Assigned Tasks
                      </p>
                      <ul style={{ fontSize: '11px', color: '#515f74', margin: 0, paddingLeft: '16px' }}>
                        {member.assigned_task_indices.map(taskIdx => (
                          <li key={taskIdx}>
                            {plan.tasks?.[taskIdx]?.title || `Task ${taskIdx + 1}`}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
              {(!plan.members || plan.members.length === 0) && (
                <p style={{ fontSize: '14px', color: '#6b7280', fontStyle: 'italic' }}>
                  No members specified
                </p>
              )}
            </div>
          </Section>

          {/* TASKS Section */}
          <Section title="TASKS" sectionKey="tasks" comments={sectionComments} onComment={handleCommentChange}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {plan.tasks?.map((task, idx) => (
                <div key={idx} style={{ border: '1px solid #c7c4d8', borderRadius: '10px',
                                        padding: '16px', backgroundColor: '#faf8ff' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '8px' }}>
                    <div>
                      <p style={{ fontSize: '14px', fontWeight: 600, color: '#131b2e', marginBottom: '4px' }}>
                        {task.title}
                      </p>
                      <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                        <span style={{ fontSize: '12px', color: '#515f74' }}>
                          Due: {task.due_date || 'No date'}
                        </span>
                        <span style={{ fontSize: '12px', padding: '2px 8px', borderRadius: '4px',
                                      backgroundColor: task.priority === 'high' ? '#fee2e2' : 
                                                      task.priority === 'medium' ? '#fef3c7' : '#d1fae5',
                                      color: task.priority === 'high' ? '#dc2626' :
                                             task.priority === 'medium' ? '#92400e' : '#065f46' }}>
                          {task.priority || 'medium'} priority
                        </span>
                        {task.ai_suggested && (
                          <span style={{ fontSize: '11px', padding: '2px 6px', borderRadius: '4px',
                                        backgroundColor: '#dbeafe', color: '#1e40af' }}>
                            AI-suggested
                          </span>
                        )}
                      </div>
                    </div>
                    <span style={{ fontSize: '12px', color: '#515f74' }}>
                      Assigned to: {task.assigned_to || 'Unassigned'}
                    </span>
                  </div>
                  <p style={{ fontSize: '13px', color: '#515f74', lineHeight: '1.6', marginBottom: '8px' }}>
                    {task.description || 'No description provided.'}
                  </p>
                  {task.reasoning && (
                    <div style={{ padding: '8px', backgroundColor: '#fefce8', borderRadius: '6px',
                                  borderLeft: '3px solid #f59e0b', marginTop: '8px' }}>
                      <p style={{ fontSize: '11px', fontWeight: 600, color: '#92400e', marginBottom: '2px' }}>
                        AI Reasoning
                      </p>
                      <p style={{ fontSize: '11px', color: '#92400e' }}>
                        {task.reasoning}
                      </p>
                    </div>
                  )}
                </div>
              ))}
              {(!plan.tasks || plan.tasks.length === 0) && (
                <p style={{ fontSize: '14px', color: '#6b7280', fontStyle: 'italic' }}>
                  No tasks specified
                </p>
              )}
            </div>
          </Section>
        </div>

        {/* Action bar */}
        <div style={{ padding: '16px', borderTop: '1px solid #c7c4d8',
                      display: 'flex', justifyContent: 'space-between',
                      backgroundColor: '#ffffff' }}>
          <button onClick={onClose}
                  style={{ padding: '10px 20px', borderRadius: '10px',
                           border: '1px solid #c7c4d8', backgroundColor: '#ffffff',
                           color: '#515f74', fontWeight: 600, cursor: 'pointer' }}>
            ✗ Cancel
          </button>

          <div style={{ display: 'flex', gap: '12px' }}>
            {/* Show Request Changes only if any comment is filled in */}
            {hasComments && (
              <button onClick={() => onRequestChanges(sectionComments, generalNote)}
                      style={{ padding: '10px 20px', borderRadius: '10px',
                               border: '1px solid #4f46e5', backgroundColor: '#f2f3ff',
                               color: '#4f46e5', fontWeight: 600, cursor: 'pointer' }}>
                ↺ Request Changes
              </button>
            )}
            <button onClick={() => onProceed(plan)}
                    style={{ padding: '10px 24px', borderRadius: '10px',
                             border: 'none', backgroundColor: '#4f46e5',
                             color: '#ffffff', fontWeight: 600, cursor: 'pointer' }}>
              ✓ Proceed
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Section component for each plan section
function Section({ title, children, sectionKey, comments, onComment }) {
  const [showComment, setShowComment] = useState(false);
  
  return (
    <div style={{ border: '1px solid #c7c4d8', borderRadius: '12px',
                  marginBottom: '24px', overflow: 'hidden' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '12px 16px', backgroundColor: '#f2f3ff',
                    borderBottom: '1px solid #c7c4d8' }}>
        <span style={{ fontWeight: 700, fontSize: '13px', color: '#131b2e',
                       textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {title}
        </span>
        <button onClick={() => setShowComment(!showComment)}
                style={{ background: 'none', border: 'none', cursor: 'pointer',
                         fontSize: '18px', color: comments[sectionKey] ? '#4f46e5' : '#515f74',
                         padding: '4px' }}>
          💬
        </button>
      </div>
      <div style={{ padding: '20px' }}>{children}</div>
      {showComment && (
        <div style={{ padding: '12px 16px', borderTop: '1px solid #c7c4d8',
                      backgroundColor: '#fffbf2' }}>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, 
                        color: '#92400e', marginBottom: '8px' }}>
            Comments for {title}
          </label>
          <textarea
            placeholder={`What changes would you like for ${title.toLowerCase()}?`}
            value={comments[sectionKey] || ''}
            onChange={e => onComment(sectionKey, e.target.value)}
            style={{ width: '100%', minHeight: '60px', border: '1px solid #c7c4d8',
                     borderRadius: '8px', padding: '8px', fontSize: '13px',
                     color: '#131b2e', resize: 'vertical', outline: 'none' }}
          />
        </div>
      )}
    </div>
  );
}