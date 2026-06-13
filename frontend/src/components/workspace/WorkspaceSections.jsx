import { useState } from 'react'

function ChipList({ items, onAdd, onRemove, placeholder }) {
  const [input, setInput] = useState('')
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {items.map(item => (
          <div key={item} className="flex items-center gap-2 rounded-full border border-[#c7c4d8] bg-white px-3 py-1">
            <span className="text-sm text-[#131b2e]">{item}</span>
            <button type="button" onClick={() => onRemove(item)} className="text-[#777587] hover:text-[#131b2e]">×</button>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 mt-2">
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              e.preventDefault()
              if (input.trim()) {
                onAdd(input.trim())
                setInput('')
              }
            }
          }}
          placeholder={placeholder}
          className="flex-1 rounded-lg border border-[#c7c4d8] px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={() => {
            if (!input.trim()) return
            onAdd(input.trim())
            setInput('')
          }}
          className="rounded-lg bg-[#3525cd] px-4 py-2 text-sm font-semibold text-white"
        >
          Add
        </button>
      </div>
    </div>
  )
}

function DisplayChips({ items }) {
  if (!items?.length) return <p className="text-sm text-[#777587]">Not defined yet.</p>
  return (
    <div className="flex flex-wrap gap-2">
      {items.map(item => (
        <span key={item} className="rounded-full border border-[#c7c4d8] bg-white px-3 py-1 text-sm text-[#131b2e]">{item}</span>
      ))}
    </div>
  )
}

function WorkspaceSection({
  title,
  description,
  values,
  placeholder,
  isEditing,
  onEdit,
  onSave,
  onCancel,
  onAdd,
  onRemove,
  saving,
}) {
  return (
    <div className="bg-white border border-[#c7c4d8] rounded-2xl p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-[#131b2e]">{title}</h3>
          <p className="text-sm text-[#515f74] mt-1">{description}</p>
        </div>
        {isEditing ? (
          <button type="button" onClick={onCancel} className="text-sm text-[#464555] hover:text-[#131b2e]">Cancel</button>
        ) : (
          <button type="button" onClick={onEdit} className="text-sm font-medium text-[#3525cd] hover:text-[#1d1e9d]">Edit</button>
        )}
      </div>

      <div className="mt-4">
        {isEditing ? (
          <ChipList items={values} onAdd={onAdd} onRemove={onRemove} placeholder={placeholder} />
        ) : (
          <DisplayChips items={values} />
        )}
      </div>

      {isEditing && (
        <div className="mt-4">
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="rounded-lg bg-[#3525cd] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      )}
    </div>
  )
}

export { ChipList, DisplayChips, WorkspaceSection }
