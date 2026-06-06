export default function ConnectorChatSettings({ 
  connectedConnectors = [], 
  tokenUsage = { used: 0, limit: 1000000 },
  onClose
}) {
  const { used, limit } = tokenUsage
  const pct = limit > 0 ? Math.round((used / limit) * 100) : 0
  const remaining = limit - used
  const hoursRemaining = Math.ceil(remaining / 10000)
  const isAtLimit = pct >= 100

  return (
    <div 
      className="absolute right-0 top-full mt-2 w-64 bg-white border border-[#c7c4d8] rounded-xl shadow-xl overflow-hidden z-50"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="px-4 py-3 bg-[#f2f3ff] border-b border-[#c7c4d8]">
        <h4 className="text-sm font-semibold text-[#3525cd] flex items-center gap-2">
          <span className="material-symbols-outlined text-[#3525cd] text-xs">settings</span>
          Chat Settings
        </h4>
      </div>

      {/* Connected Connectors */}
      <div className="p-4">
        <p className="text-xs font-semibold text-[#515f74] uppercase tracking-wider mb-3">Connectors Available</p>
        <div className="space-y-2">
          {connectedConnectors.length === 0 ? (
            <p className="text-xs text-[#515f74]">No connectors configured</p>
          ) : (
            connectedConnectors.map(connector => (
              <div key={connector} className="flex items-center gap-2 px-3 py-2 bg-[#f8f9ff] rounded-lg border border-[#e9e9ff]">
                <span className="material-symbols-outlined text-[#3525cd] text-xs">
                  {connector === 'github' ? 'terminal' : 'folder_shared'}
                </span>
                <span className="text-xs font-medium text-[#131b2e] capitalize">{connector}</span>
                <span className="ml-auto text-[10px] text-[#3525cd] bg-[#e2e7ff] px-2 py-0.5 rounded-full">read-only</span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Token Usage */}
      <div className="px-4 pb-4 border-t border-[#c7c4d8]">
        <p className="text-xs font-semibold text-[#515f74] uppercase tracking-wider mb-3">Token Usage</p>
        
        <div className="flex justify-between text-xs text-[#464555] mb-1.5">
          <span>Used: {used.toLocaleString()} / {limit.toLocaleString()}</span>
          <span>{pct}%</span>
        </div>
        
        <div className="h-2 bg-[#e2e7ff] rounded-full overflow-hidden mb-2">
          <div 
            className={`h-full transition-all duration-500 ${isAtLimit ? 'bg-[#ba1a1a]' : 'bg-[#3525cd]'}`}
            style={{ width: `${Math.min(100, pct)}%` }}
          />
        </div>

        {isAtLimit ? (
          <p className="text-[10px] text-[#ba1a1a]">
            Token limit reached. Resets in approximately {hoursRemaining} hours.
          </p>
        ) : (
          <p className="text-[10px] text-[#515f74]">
            {remaining.toLocaleString()} tokens remaining
          </p>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-2 bg-[#f2f3ff] border-t border-[#c7c4d8]">
        <button 
          onClick={onClose}
          className="w-full py-2 text-xs font-semibold text-[#3525cd] hover:bg-[#e2e7ff] rounded-lg transition-colors"
        >
          Close Settings
        </button>
      </div>
    </div>
  )
}
