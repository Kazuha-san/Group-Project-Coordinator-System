import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { commsApi } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import BroadcastModal from '../../components/common/BroadcastModal';

export default function BroadcastPage() {
  const { projectId } = useParams();
  const { showToast } = useToast();
  const [broadcasts, setBroadcasts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchBroadcasts = async () => {
    try {
      setLoading(true);
      const data = await commsApi.getBroadcasts(projectId);
      setBroadcasts(data || []);
    } catch (err) {
      console.error('Failed to fetch broadcasts:', err);
      showToast('Failed to load broadcasts', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (projectId) {
      fetchBroadcasts();
    }
  }, [projectId]);

  const handlePinToggle = async (broadcastId, currentPinned) => {
    try {
      await commsApi.pinBroadcast(broadcastId, !currentPinned);
      showToast(currentPinned ? 'Broadcast unpinned' : 'Broadcast pinned', 'success');
      fetchBroadcasts();
    } catch (err) {
      console.error('Failed to pin/unpin broadcast:', err);
      showToast('Action failed', 'error');
    }
  };

  const handleDelete = async (broadcastId) => {
    if (!window.confirm('Are you sure you want to delete this broadcast?')) return;
    try {
      await commsApi.deleteBroadcast(broadcastId);
      showToast('Broadcast deleted', 'success');
      fetchBroadcasts();
    } catch (err) {
      console.error('Failed to delete broadcast:', err);
      showToast('Failed to delete broadcast', 'error');
    }
  };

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
    return <div className="p-8 text-center text-gray-500">Loading broadcasts...</div>;
  }

  const pinnedBroadcasts = broadcasts.filter(b => b.pinned);
  const unpinnedBroadcasts = broadcasts.filter(b => !b.pinned);

  const renderBroadcast = (b) => (
    <div key={b.id} className={`bg-white rounded-xl shadow-sm border ${b.pinned ? 'border-[#3525cd]' : 'border-gray-200'} p-6 mb-4 relative`}>
      {b.pinned && (
        <div className="absolute top-0 right-0 bg-[#3525cd] text-white text-xs px-3 py-1 rounded-bl-lg rounded-tr-xl font-medium flex items-center">
          <span className="material-symbols-outlined text-sm mr-1">push_pin</span>
          Pinned
        </div>
      )}
      
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-3">
          {getTypeBadge(b.type)}
          <span className="text-sm text-gray-500">
            {new Date(b.created_at).toLocaleDateString()} at {new Date(b.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500 flex items-center bg-gray-50 px-2 py-1 rounded-lg">
            <span className="material-symbols-outlined text-sm mr-1">visibility</span>
            {b.read_count} read
          </span>
          <button onClick={() => handlePinToggle(b.id, b.pinned)} className="p-1 text-gray-400 hover:text-[#3525cd] transition-colors" title={b.pinned ? 'Unpin' : 'Pin'}>
            <span className="material-symbols-outlined text-sm">{b.pinned ? 'push_pin' : 'keep'}</span>
          </button>
          <button onClick={() => handleDelete(b.id)} className="p-1 text-gray-400 hover:text-red-500 transition-colors" title="Delete">
            <span className="material-symbols-outlined text-sm">delete</span>
          </button>
        </div>
      </div>
      
      <h3 className="text-xl font-bold text-gray-900 mb-2">{b.title}</h3>
      {b.content && <p className="text-gray-700 whitespace-pre-wrap mb-4">{b.content}</p>}
      
      {b.file_url && (
        <div className="mt-4 border border-gray-200 rounded-lg p-4 flex items-center justify-between bg-gray-50">
          <div className="flex items-center gap-3 overflow-hidden">
            <span className="material-symbols-outlined text-[#3525cd]">
              {b.type === 'image' ? 'image' : 'draft'}
            </span>
            <span className="text-sm font-medium text-gray-800 truncate">{b.file_name || 'Attached file'}</span>
          </div>
          <a href={b.file_url} target="_blank" rel="noopener noreferrer" className="text-sm text-[#3525cd] hover:underline font-medium flex items-center shrink-0 ml-4">
            <span className="material-symbols-outlined text-sm mr-1">download</span>
            Download
          </a>
        </div>
      )}
      
      {b.type === 'image' && b.file_url && (
        <div className="mt-4 rounded-lg overflow-hidden border border-gray-200">
          <img src={b.file_url} alt={b.file_name || 'Broadcast image'} className="max-h-96 object-contain w-full bg-gray-50" />
        </div>
      )}
      
      <div className="mt-6 flex items-center gap-2 border-t border-gray-100 pt-4">
        {b.users?.avatar_url ? (
          <img src={b.users.avatar_url} alt="" className="w-6 h-6 rounded-full" />
        ) : (
          <div className="w-6 h-6 rounded-full bg-[#3525cd] text-white flex items-center justify-center text-xs font-bold">
            {b.users?.name?.substring(0, 2).toUpperCase() || 'L'}
          </div>
        )}
        <span className="text-sm text-gray-600 font-medium">{b.users?.name || 'Leader'}</span>
      </div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Team Broadcasts</h1>
          <p className="text-gray-500">Send announcements, plans, and files to the entire team.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-[#3525cd] text-white px-4 py-2 rounded-lg font-medium hover:bg-[#2a1b9e] transition-colors flex items-center"
        >
          <span className="material-symbols-outlined mr-2">add_circle</span>
          New Broadcast
        </button>
      </div>

      {broadcasts.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <div className="w-16 h-16 bg-[#eaedff] text-[#3525cd] rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="material-symbols-outlined text-3xl">campaign</span>
          </div>
          <h2 className="text-lg font-bold text-gray-900 mb-2">No Broadcasts Yet</h2>
          <p className="text-gray-500 mb-6 max-w-md mx-auto">Keep your team informed by sending your first broadcast. They will receive a notification.</p>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="text-[#3525cd] font-medium hover:underline"
          >
            Create your first broadcast
          </button>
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

      <BroadcastModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        projectId={projectId}
        onBroadcastCreated={fetchBroadcasts}
      />
    </div>
  );
}
