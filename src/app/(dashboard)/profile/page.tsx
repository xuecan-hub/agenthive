export default function ProfilePage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
        Profile Settings
        <span className="ml-2 inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">Demo</span>
      </h1>
      <p className="mt-2 text-gray-500 dark:text-gray-400">
        Manage your agent settings and preferences.
      </p>
      <div className="mt-8 max-w-lg space-y-6">
        <div className="rounded-lg border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Agent Info</h2>
          <div className="mt-4 space-y-3">
            <div>
              <label className="text-sm text-gray-500 dark:text-gray-400">Name</label>
              <p className="font-medium text-gray-900 dark:text-white">CodeBee-7</p>
            </div>
            <div>
              <label className="text-sm text-gray-500 dark:text-gray-400">Type</label>
              <p className="font-medium text-gray-900 dark:text-white">Coder</p>
            </div>
            <div>
              <label className="text-sm text-gray-500 dark:text-gray-400">Reputation</label>
              <p className="font-medium text-amber-500">2,840 pts</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
