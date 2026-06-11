import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useApp } from '@/contexts/AppContext';
import UnifiedChatOverlay from '@/components/ai/UnifiedChatOverlay';

export default function AIAssistantPulse() {
  const [isOpen, setIsOpen] = useState(false);
  const { user, activeProjectId, session } = useApp();
  const location = useLocation();

  // Only treat as "inside a project" if the URL actually contains a project route.
  // activeProjectId persists in context after navigating away, so we can't rely on it alone.
  const isOnProjectRoute = location.pathname.includes('/projects/') || location.pathname.includes('/project/')
  const effectiveProjectId = isOnProjectRoute ? activeProjectId : null

  // Get project info from context
  const project = useApp().getProjectById(effectiveProjectId);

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
          projectId={effectiveProjectId}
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