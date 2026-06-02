import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { commsApi } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';

export default function TeamBroadcastPage() {
  const { projectId } = useParams();
  const { showToast } = useToast();
  const [broadcasts, setBroadcasts] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchBroadcasts = async () => {
    try {
      setLoading(true);
      const data = await commsApi.getBroadcasts(projectId);
      setBroadcasts(data || []);
      
      // Mark unread broadcasts as read
      const unreadBroadcasts = (data || []).filter(b => !b.read_by_me);
      for (const b of unreadBroadcasts) {
        try {
          await commsApi.markBroadcastRead(b.id);
        } catch (e) {
          console.error('Failed to mark read', e);
        }
      }
      
    } catch (err) {
      console.error('Failed to fetch broadcasts:', err);
      showToast('Failed to load announcements', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (projectId) {
      fetchBroadcasts();
    }
  }, [projectId]);

  const getTypeBadge = (type) => {
    switch(type) {
      case 'announcement': return <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full font-medium">Announcement</span>;
      case 'meeting_report': return <span className="bg-purple-100 text-purple-800 text-xs px-2 py-1 rounded-full font-medium">Meeting Report</span>;
      case 'plan': return <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full font-medium">Plan</span>;
      case 'file': return <span className="bg-gray-100 text-gray-800 text-xs px-2 py-1 rounded-full font-medium">File</span>;
      case 'image': return <span className="bg-teal-100 text-teal-800 text-xs px-2 py-1 rounded-full font-medium">Image</span>;
      default: return <span className="bg-gray-100 text-gray-800 text-xs px-2 py-1 rounded-full font-medium">General</span>;
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-500">Loading announcements...</div>;
  }

  const pinnedBroadcasts = broadcasts.filter(b => b.pinned);
  const unpinnedBroadcasts = broadcasts.filter(b => !b.pinned);

  const renderBroadcast = (b) => (
    <div key={b.id} className={`bg-white rounded-xl shadow-sm border ${b.pinned ? 'border-[#3525cd]' : 'border-gray-200'} p-6 mb-4 relative transition-all hover:shadow-md`}>
      {b.pinned && (
        <div className="absolute top-0 right-0 bg-[#3525cd] text-white text-xs px-3 py-1 rounded-bl-lg rounded-tr-xl font-medium flex items-center">
          <span className="material-symbols-outlined text-sm mr-1">push_pin</span>
          Pinned
        </div>
      )}
      
      {!b.read_by_me && !b.pinned && (
         <div className="absolute top-4 right-4 w-3 h-3 bg-[#ba1a1a] rounded-full" title="New unread announcement"></div>
      )}
      
      <div className="flex items-center gap-3 mb-4">
        {getTypeBadge(b.type)}
        <span className="text-sm text-gray-500">
          {new Date(b.created_at).toLocaleDateString()} at {new Date(b.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
      
      <h3 className="text-xl font-bold text-gray-900 mb-2">{b.title}</h3>
      {b.content && <p className="text-gray-700 whitespace-pre-wrap mb-4">{b.content}</p>}
      
      {b.file_url && (
        <div className="mt-4 border border-gray-200 rounded-lg p-4 flex items-center justify-between bg-gray-50 hover:bg-gray-100 transition-colors">
          <div className="flex items-center gap-3 overflow-hidden">
            <span className="material-symbols-outlined text-[#3525cd]">
              {b.type === 'image' ? 'image' : 'draft'}
            </span>
            <span className="text-sm font-medium text-gray-800 truncate">{b.file_name || 'Attached file'}</span>
          </div>
          <a href={b.file_url} target="_blank" rel="noopener noreferrer" className="text-sm bg-white border border-gray-200 text-[#3525cd] hover:bg-gray-50 px-3 py-1.5 rounded-lg font-medium flex items-center shrink-0 ml-4 shadow-sm transition-colors">
            <span className="material-symbols-outlined text-sm mr-1">download</span>
            Download
          </a>
        </div>
      )}
      
      {b.type === 'image' && b.file_url && (
        <div className="mt-4 rounded-lg overflow-hidden border border-gray-200 bg-gray-50 flex justify-center">
          <img src={b.file_url} alt={b.file_name || 'Broadcast image'} className="max-h-96 object-contain" />
        </div>
      )}
      
      <div className="mt-6 flex items-center gap-2 border-t border-gray-100 pt-4">
        {b.users?.avatar_url ? (
          <img src={b.users.avatar_url} alt="" className="w-6 h-6 rounded-full ring-2 ring-white" />
        ) : (
          <div className="w-6 h-6 rounded-full bg-[#3525cd] text-white flex items-center justify-center text-xs font-bold ring-2 ring-white">
            {b.users?.name?.substring(0, 2).toUpperCase() || 'L'}
          </div>
        )}
        <span className="text-sm text-gray-600 font-medium">Sent by <span className="text-gray-900">{b.users?.name || 'Leader'}</span></span>
      </div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Announcements</h1>
        <p className="text-gray-500">Updates, plans, and files shared by your project leader.</p>
      </div>

      {broadcasts.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <div className="w-16 h-16 bg-gray-50 text-gray-400 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="material-symbols-outlined text-3xl">inbox</span>
          </div>
          <h2 className="text-lg font-bold text-gray-900 mb-2">No Announcements</h2>
          <p className="text-gray-500 max-w-md mx-auto">Your project leader hasn't sent any announcements yet.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {pinnedBroadcasts.length > 0 && (
            <div className="mb-8">
              <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4 px-2">Pinned</h2>
              <div className="space-y-4">
                {pinnedBroadcasts.map(renderBroadcast)}
              </div>
            </div>
          )}
          
          {unpinnedBroadcasts.length > 0 && (
            <div>
              {pinnedBroadcasts.length > 0 && (
                <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4 px-2">Recent</h2>
              )}
              <div className="space-y-4">
                {unpinnedBroadcasts.map(renderBroadcast)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
