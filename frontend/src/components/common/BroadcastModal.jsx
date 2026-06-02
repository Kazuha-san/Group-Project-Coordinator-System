import React, { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { commsApi } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';

export default function BroadcastModal({ isOpen, onClose, projectId, onBroadcastCreated }) {
  const { showToast } = useToast();
  const [type, setType] = useState('announcement');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [file, setFile] = useState(null);
  const [pinned, setPinned] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Title is required', 'error');
      return;
    }
    setLoading(true);

    let fileUrl = null;
    let fileName = null;
    let fileType = null;

    try {
      if (file) {
        const fileExt = file.name.split('.').pop();
        const uniqueName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
        const filePath = `${projectId}/broadcast/${uniqueName}`;

        const { data, error } = await supabase.storage
          .from('project-files')
          .upload(filePath, file);

        if (error) throw error;

        const { data: publicUrlData } = supabase.storage
          .from('project-files')
          .getPublicUrl(filePath);

        fileUrl = publicUrlData.publicUrl;
        fileName = file.name;
        fileType = file.type;
      }

      await commsApi.createBroadcast(projectId, {
        type,
        title,
        content,
        file_url: fileUrl,
        file_name: fileName,
        file_type: fileType,
        pinned
      });

      showToast('Broadcast sent successfully', 'success');
      onBroadcastCreated();
      onClose();
    } catch (err) {
      console.error('Failed to create broadcast:', err);
      showToast('Failed to send broadcast', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden border border-gray-100">
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
          <h2 className="text-xl font-semibold text-gray-800 flex items-center">
            <span className="material-symbols-outlined mr-2 text-[#3525cd]">campaign</span>
            New Broadcast
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3525cd] bg-white text-gray-700"
            >
              <option value="announcement">Announcement</option>
              <option value="meeting_report">Meeting Report</option>
              <option value="plan">Plan</option>
              <option value="file">File</option>
              <option value="image">Image</option>
              <option value="general">General</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3525cd]"
              placeholder="E.g., Weekly Team Update"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Content</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3525cd] h-32 resize-none"
              placeholder="Write your broadcast message..."
            ></textarea>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Attachment (optional)</label>
            <input
              type="file"
              onChange={handleFileChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[#eaedff] file:text-[#3525cd] hover:file:bg-[#d5e3fc] cursor-pointer"
            />
          </div>

          <div className="flex items-center pt-1">
            <input
              type="checkbox"
              id="pinned"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="h-4 w-4 text-[#3525cd] focus:ring-[#3525cd] border-gray-300 rounded cursor-pointer"
            />
            <label htmlFor="pinned" className="ml-2 block text-sm text-gray-900 cursor-pointer">
              Pin to top
            </label>
          </div>

          <div className="pt-4 flex justify-end space-x-3 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-[#3525cd] text-white font-medium rounded-lg hover:bg-[#2a1b9e] transition-colors disabled:opacity-50 flex items-center shadow-sm"
            >
              {loading ? (
                <>
                  <span className="material-symbols-outlined animate-spin mr-2 text-sm">progress_activity</span>
                  Sending...
                </>
              ) : (
                'Broadcast'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
