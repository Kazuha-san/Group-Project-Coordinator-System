import { useState, useEffect } from 'react';

export default function ChatHistorySidebar({ userId, activeSessionId, onSelectSession, onNewChat }) {
  const [sessions, setSessions] = useState([]);

  useEffect(() => {
    if (userId) {
      loadSessions();
    }
  }, [userId]);

  const loadSessions = () => {
    const key = `nexus_chat_sessions_${userId}`;
    try {
      const stored = JSON.parse(localStorage.getItem(key) || '[]');
      setSessions(stored);
    } catch (err) {
      console.error('Failed to load sessions:', err);
      setSessions([]);
    }
  };

  const grouped = groupByDay(sessions);

  return (
    <div style={{ width: '260px', display: 'flex', flexDirection: 'column',
                  backgroundColor: '#faf8ff', borderRight: '1px solid #c7c4d8' }}>
      <div style={{ padding: '16px', borderBottom: '1px solid #c7c4d8' }}>
        <span style={{ fontSize: '13px', fontWeight: 700, color: '#131b2e' }}>
          Chat History
        </span>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
        {Object.entries(grouped).map(([group, items]) =>
          items.length > 0 && (
            <div key={group}>
              <p style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280',
                          padding: '8px 8px 4px', textTransform: 'uppercase',
                          letterSpacing: '0.05em' }}>
                {group === 'today' ? 'Today' : group === 'yesterday' ? 'Yesterday' : 'Older'}
              </p>
              {items.map(session => (
                <button key={session.id} onClick={() => onSelectSession(session)}
                        style={{
                          width: '100%', textAlign: 'left', padding: '8px 10px',
                          borderRadius: '8px', border: 'none', cursor: 'pointer',
                          fontSize: '13px', color: '#515f74',
                          backgroundColor: session.id === activeSessionId ? '#f2f3ff' : 'transparent',
                          display: 'block', overflow: 'hidden',
                          whiteSpace: 'nowrap', textOverflow: 'ellipsis',
                        }}>
                  {session.title}
                </button>
              ))}
            </div>
          )
        )}
      </div>

      <div style={{ padding: '12px', borderTop: '1px solid #c7c4d8' }}>
        <button onClick={onNewChat}
                style={{ width: '100%', padding: '8px', borderRadius: '8px',
                         border: '1px solid #c7c4d8', backgroundColor: '#ffffff',
                         color: '#4f46e5', fontWeight: 600, fontSize: '13px',
                         cursor: 'pointer', display: 'flex', alignItems: 'center',
                         justifyContent: 'center', gap: '6px' }}>
          <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>add</span>
          New Chat
        </button>
      </div>
    </div>
  );
}

// Helper: group sessions by day
function groupByDay(sessions) {
  const now = new Date();
  const today = now.toDateString();
  const yesterday = new Date(now - 86400000).toDateString();
  
  return sessions.reduce((acc, s) => {
    const d = new Date(s.createdAt).toDateString();
    if (d === today) acc.today.push(s);
    else if (d === yesterday) acc.yesterday.push(s);
    else acc.older.push(s);
    return acc;
  }, { today: [], yesterday: [], older: [] });
}