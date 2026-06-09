import { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import UnifiedChatOverlay from '@/components/ai/UnifiedChatOverlay';

export default function AIAssistantPulse() {
  const [isOpen, setIsOpen] = useState(false);
  const { user, activeProjectId, session } = useApp();
  
  // Get project info from context
  const project = useApp().getProjectById(activeProjectId);

  return (
    <>
      {/* Floating button — bottom right */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          style={{
            position: 'fixed', bottom: '32px', right: '32px',
            width: '56px', height: '56px', borderRadius: '50%',
            background: 'linear-gradient(135deg, #4f46e5, #6750a4)',
            border: 'none', cursor: 'pointer', zIndex: 9999,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 8px 24px rgba(79,70,229,0.4)',
          }}
          aria-label="Open Nexus AI"
        >
          <span className="material-symbols-outlined"
                style={{ color: '#ffffff', fontSize: '24px' }}>
            auto_awesome
          </span>
        </button>
      )}

      {/* Overlay */}
      {isOpen && (
        <UnifiedChatOverlay
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          projectId={activeProjectId}
          userId={user?.id}
          userRole={user?.role || 'member'}
          projectType={project?.project_type || 'software'}
          connectedConnectors={
            Object.keys(project?.connectors || {}).filter(k => project.connectors[k])
          }
        />
      )}
    </>
  );
}