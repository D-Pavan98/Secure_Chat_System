import { FiX } from 'react-icons/fi';
import { format } from 'date-fns';
import { useEffect, useState } from "react";
import api from "../services/api";

const UserProfile = ({ user, onClose }) => {
  const [profile, setProfile] = useState(user);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get(`/users/${user._id}`);
        if (res.data.success) {
          setProfile(res.data.data);
        }
      } catch (err) {
        console.error(err);
      }
    };

    if (user?._id) fetchProfile();
  }, [user]);
  
    if (!profile) return null;

  return (
    <div className="w-96 max-w-full h-full border-l border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex flex-col shadow-xl">
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">User Info</h2>
        <button
          onClick={onClose}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          <FiX className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="text-center mb-6">
          <div className="w-24 h-24 rounded-full bg-telegram-blue flex items-center justify-center text-white text-3xl font-semibold mx-auto mb-4">
            {profile?.username?.charAt(0).toUpperCase() || 'U'}
          </div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-1">
            {profile?.username || 'Unknown'}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">{profile?.email}</p>
        </div>

        {profile?.bio && (
          <div className="mb-6">
            <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Bio</h4>
            <p className="text-sm text-gray-600 dark:text-gray-400">{profile.bio}</p>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Status</h4>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {profile?.isOnline ? (
                <span className="text-green-500">Online</span>
              ) : (
                <span>Last seen {format(new Date(profile?.lastSeen || Date.now()), 'PPp')}</span>
              )}
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Member since</h4>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {format(new Date(profile?.createdAt || Date.now()), 'MMMM yyyy')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfile;
